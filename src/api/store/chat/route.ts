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

// Helper to get or create cart - reads from cookies (_medusa_cart_id)
async function getOrCreateCart(
  req: MedusaRequest,
  res: MedusaResponse
): Promise<string> {
  // Extract cart ID from cookie (_medusa_cart_id is the standard Medusa cookie name)
  const cookieCartId = req.cookies?._medusa_cart_id;

  console.log("🔍 Cart resolution:", {
    cookieCartId,
    sessionCartId: req.session?.cartId,
  });

  // Priority 1: Use cart ID from cookie (_medusa_cart_id)
  if (cookieCartId) {
    try {
      const cartModuleService = req.scope.resolve(Modules.CART);
      await cartModuleService.retrieveCart(cookieCartId);
      console.log("✅ Using cart from cookie:", cookieCartId);
      // Sync session with cookie
      if (req.session) {
        req.session.cartId = cookieCartId;
      }
      return cookieCartId;
    } catch (error) {
      console.log("⚠️  Cookie cart ID not found in database, will create new one");
    }
  }

  // Priority 2: Check if cart exists in session (fallback)
  if (req.session?.cartId) {
    try {
      const cartModuleService = req.scope.resolve(Modules.CART);
      await cartModuleService.retrieveCart(req.session.cartId);
      console.log("✅ Using cart from session:", req.session.cartId);
      // Set cookie to sync with session
      res.cookie("_medusa_cart_id", req.session.cartId, {
        maxAge: 1000 * 60 * 60 * 24 * 365, // 1 year
        httpOnly: true,
        sameSite: "lax",
      });
      return req.session.cartId;
    } catch (error) {
      console.log("⚠️  Session cart not found in database");
    }
  }

  // Priority 3: Create new cart (backup - normally frontend creates cart)
  console.log("ℹ️  Creating new cart as fallback");

  const regionModuleService = req.scope.resolve(Modules.REGION);
  const [regions] = await regionModuleService.listAndCountRegions({}, { take: 1 });

  if (!regions || regions.length === 0) {
    throw new Error("No regions available. Please configure regions first.");
  }

  const region = regions[0];

  const { result } = await createCartWorkflow(req.scope).run({
    input: {
      region_id: region.id,
      currency_code: region.currency_code,
    },
  });

  // Set cookie for frontend
  res.cookie("_medusa_cart_id", result.id, {
    maxAge: 1000 * 60 * 60 * 24 * 365, // 1 year
    httpOnly: true,
    sameSite: "lax",
  });

  // Store in session
  if (req.session) {
    req.session.cartId = result.id;
  }
  console.log("✨ Created new cart and set cookie:", result.id);

  return result.id;
}

// GET endpoint to check session status
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const cartId = await getOrCreateCart(req, res);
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
      cartId: cartId,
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

    console.log("Message received:", message);

    if (!message) {
      return res.status(400).json({
        error: "Message is required",
      });
    }

    // Get or create cart - reads from _medusa_cart_id cookie
    const cartId = await getOrCreateCart(req, res);

    console.log("Using cart ID:", cartId);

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
      // Get ALL tool use blocks (Claude may call multiple tools in parallel)
      const toolUseBlocks = response.content.filter(
        (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
      );

      if (toolUseBlocks.length === 0) break;

      console.log(`Processing ${toolUseBlocks.length} tool call(s)`);

      // Execute all tools in parallel
      const toolResults = await Promise.allSettled(
        toolUseBlocks.map(async (toolUseBlock) => {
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

          return {
            toolUseId: toolUseBlock.id,
            result: await executeTool(toolUseBlock.name, toolInput, req.scope),
          };
        })
      );

      // Add assistant message with tool uses
      messages.push({
        role: "assistant",
        content: response.content,
      });

      // Add tool results for ALL tools
      const toolResultContent = toolResults.map((result, index) => {
        if (result.status === "fulfilled") {
          return {
            type: "tool_result" as const,
            tool_use_id: result.value.toolUseId,
            content: JSON.stringify(result.value.result),
          };
        } else {
          // Handle failed tool execution
          return {
            type: "tool_result" as const,
            tool_use_id: toolUseBlocks[index].id,
            content: JSON.stringify({
              error: result.reason instanceof Error ? result.reason.message : "Unknown error",
            }),
            is_error: true,
          };
        }
      });

      messages.push({
        role: "user",
        content: toolResultContent,
      });

      // Get next response from Claude
      response = await anthropic.messages.create({
        model,
        max_tokens: 1024,
        system: systemPrompt,
        messages,
        tools: toolDefinitions,
      });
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
      cartId: cartId, // Return cart ID for reference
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
