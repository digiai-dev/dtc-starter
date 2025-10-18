import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import Anthropic from "@anthropic-ai/sdk";
import { toolDefinitions, executeTool } from "../../../tools";
import { Modules } from "@medusajs/framework/utils";
import { createCartWorkflow } from "@medusajs/medusa/core-flows";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatRequest = {
  message: string;
};

// Helper to get or create cart from session
async function getOrCreateCart(req: MedusaRequest): Promise<string> {
  // Check if cart exists in session
  if (req.session.cartId) {
    // Verify cart still exists in database
    try {
      const cartModuleService = req.scope.resolve(Modules.CART);
      await cartModuleService.retrieveCart(req.session.cartId);
      return req.session.cartId;
    } catch (error) {
      // Cart no longer exists, create new one
      console.log("Cart not found, creating new one");
    }
  }

  // Get the first region (default region)
  const regionModuleService = req.scope.resolve(Modules.REGION);
  const [regions] = await regionModuleService.listAndCountRegions({}, { take: 1 });

  if (!regions || regions.length === 0) {
    throw new Error("No regions available. Please configure regions first.");
  }

  const region = regions[0];

  // Create new cart with region
  const { result } = await createCartWorkflow(req.scope).run({
    input: {
      region_id: region.id,
      currency_code: region.currency_code,
    },
  });

  // Store in session
  req.session.cartId = result.id;

  return result.id;
}

// GET endpoint to check session status
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const cartId = await getOrCreateCart(req);
    const cartModuleService = req.scope.resolve(Modules.CART);
    const cart = await cartModuleService.retrieveCart(cartId, {
      relations: ["items"],
    });

    // Initialize conversation history if not exists
    if (!req.session.conversationHistory) {
      req.session.conversationHistory = [];
    }

    return res.json({
      session_active: true,
      cart_id: cartId,
      items_count: cart.items?.length || 0,
      conversation_messages: req.session.conversationHistory.length,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

export async function POST(
  req: MedusaRequest<ChatRequest>,
  res: MedusaResponse
) {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({
        error: "Message is required",
      });
    }

    // Get or create cart from session (happens on every request)
    const cartId = await getOrCreateCart(req);

    // Get conversation history from session
    if (!req.session.conversationHistory) {
      req.session.conversationHistory = [];
    }

    // Build conversation messages for Claude
    const messages: Anthropic.MessageParam[] = [
      ...req.session.conversationHistory.map((msg: ChatMessage) => ({
        role: msg.role,
        content: msg.content,
      })),
      {
        role: "user" as const,
        content: message,
      },
    ];

    // System prompt - inform Claude about the cart ID and CPQ capabilities
    const systemPrompt = `You are a helpful shopping assistant for an e-commerce store. You can help customers:
- Browse and search for products
- Manage their shopping cart (add, update, remove items)
- Complete purchases
- **Configure CPQ product bundles (Internet, TV, VoIP services)**
- **Manage recurring subscriptions**

**CPQ Product Configuration:**
You can help customers build custom service bundles with these options:

**Internet Speeds:**
- 300 Mb/s: $50/month
- 600 Mb/s: $80/month
- 1000 Mb/s (Gigabit): $120/month

**TV Packages:**
- Basic: $20/month (standard channels)
- Standard: $40/month (100+ channels)
- Premium: $70/month (200+ channels, HD)

**VoIP Phone Service:**
- VoIP: $15/month
- VoIP Router: $50 (one-time setup fee, required for VoIP)

**Premium Addons:**
- HBO: $15/month
- Sport: $20/month

**Business Rules (IMPORTANT - you must follow these):**
1. TV Premium requires Internet ≥600 Mb/s
2. VoIP service requires VoIP Router
3. HBO addon is NOT available with Basic TV package
4. Bundle Discounts:
   - 2 services (Internet + TV, or Internet + VoIP): 10% off monthly recurring
   - 3 services (Triple Play): 15% off monthly recurring
5. Region A customers get additional 10% off gigabit internet

**Your Process for CPQ:**
1. Ask about customer needs (internet speed, TV preferences, phone service)
2. Use configure_cpq_product to validate and show real-time pricing
3. Explain any business rule violations and suggest alternatives
4. Highlight savings opportunities (e.g., "Add VoIP for just $15/month and get 15% Triple Play discount!")
5. Use add_cpq_to_cart to add the configured bundle
6. Offer subscription options (monthly or yearly billing)

**Examples:**
- User wants Premium TV → Remind them they need 600+ Mb/s internet
- User has 2 services → Suggest adding 3rd service for bigger discount
- User wants HBO with Basic TV → Explain it requires Standard or Premium TV

The customer has an active cart with ID: ${cartId}

When using cart-related tools (list_cart_products, add_to_cart, update_cart_item, remove_from_cart, process_cart, add_cpq_to_cart), always use this cart ID.

When helping customers, be friendly, conversational, and consultative. Act like a knowledgeable sales representative who wants to find the best value for the customer. Always confirm actions you take and explain pricing clearly.`;

    // Call Claude with tools
    const model = process.env.CLAUDE_MODEL || "claude-3-5-sonnet-20241022";
    let response = await anthropic.messages.create({
      model,
      max_tokens: 1024,
      system: systemPrompt,
      messages,
      tools: toolDefinitions,
    });

    // Handle tool use loop
    let finalResponse = "";

    while (response.stop_reason === "tool_use") {
      const toolUseBlock = response.content.find(
        (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
      );

      if (!toolUseBlock) break;

      // Execute the tool
      try {
        // MCP Client responsibility: Inject cartId into cart-related tools
        const toolInput = { ...(toolUseBlock.input as Record<string, any>) };
        const cartTools = [
          "list_cart_products",
          "add_to_cart",
          "update_cart_item",
          "remove_from_cart",
          "process_cart",
          "add_cpq_to_cart", // CPQ tool that needs cart ID
        ];

        if (cartTools.includes(toolUseBlock.name)) {
          // Always inject the session cart ID - MCP Client enforces this
          toolInput.cartId = cartId;
        }

        const toolResult = await executeTool(
          toolUseBlock.name,
          toolInput,
          req.scope
        );

        // Continue conversation with tool result
        messages.push({
          role: "assistant",
          content: response.content,
        });

        messages.push({
          role: "user",
          content: [
            {
              type: "tool_result",
              tool_use_id: toolUseBlock.id,
              content: JSON.stringify(toolResult),
            },
          ],
        });

        // Get next response from Claude
        response = await anthropic.messages.create({
          model,
          max_tokens: 1024,
          system: systemPrompt,
          messages,
          tools: toolDefinitions,
        });
      } catch (error) {
        // Send error back to Claude
        messages.push({
          role: "assistant",
          content: response.content,
        });

        messages.push({
          role: "user",
          content: [
            {
              type: "tool_result",
              tool_use_id: toolUseBlock.id,
              content: JSON.stringify({
                error: error instanceof Error ? error.message : "Unknown error",
              }),
              is_error: true,
            },
          ],
        });

        response = await anthropic.messages.create({
          model,
          max_tokens: 1024,
          system: systemPrompt,
          messages,
          tools: toolDefinitions,
        });
      }
    }

    // Extract final text response
    const textBlock = response.content.find(
      (block): block is Anthropic.TextBlock => block.type === "text"
    );

    if (textBlock) {
      finalResponse = textBlock.text;
    }

    // Store conversation in session
    req.session.conversationHistory.push(
      { role: "user" as const, content: message },
      { role: "assistant" as const, content: finalResponse }
    );

    return res.json({
      response: finalResponse,
    });
  } catch (error) {
    console.error("Chat API Error:", error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

// DELETE endpoint to clear conversation history
export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  try {
    req.session.conversationHistory = [];

    return res.json({
      success: true,
      message: "Conversation history cleared",
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
