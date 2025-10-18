import { MedusaStoreRequest, MedusaResponse } from "@medusajs/framework/http";
import Anthropic from "@anthropic-ai/sdk";
import { toolDefinitions, executeTool } from "../../../tools";
import { Modules, MedusaError } from "@medusajs/framework/utils";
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
async function getOrCreateCart(req: MedusaStoreRequest): Promise<string> {
  console.log("[Session Debug] Session ID:", req.session.id);
  console.log("[Session Debug] Cart ID in session:", req.session.cartId);

  // Check if cart exists in session
  if (req.session.cartId) {
    // Verify cart still exists in database
    try {
      const cartModuleService = req.scope.resolve(Modules.CART);
      await cartModuleService.retrieveCart(req.session.cartId);
      console.log("[Session Debug] Using existing cart:", req.session.cartId);
      return req.session.cartId;
    } catch (error) {
      // Cart no longer exists, create new one
      console.log("[Session Debug] Cart not found in DB, creating new one");
    }
  } else {
    console.log("[Session Debug] No cart ID in session, creating new cart");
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
  console.log("[Session Debug] Created new cart and saved to session:", result.id);

  return result.id;
}

// GET endpoint to check session status
export async function GET(req: MedusaStoreRequest, res: MedusaResponse) {
  try {
    // Validate publishable API key
    if (!req.publishable_key_context?.sales_channel_ids?.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Publishable API key with associated sales channel is required"
      );
    }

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
      sales_channel_ids: req.publishable_key_context.sales_channel_ids,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

export async function POST(
  req: MedusaStoreRequest<ChatRequest>,
  res: MedusaResponse
) {
  try {
    // Validate publishable API key
    if (!req.publishable_key_context?.sales_channel_ids?.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Publishable API key with associated sales channel is required"
      );
    }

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

    // System prompt - inform Claude about the cart ID and sales channel
    const salesChannelId = req.publishable_key_context.sales_channel_ids[0];
    const systemPrompt = `You are a helpful shopping assistant for an e-commerce store. You can help customers:
- Browse and search for products
- Manage their shopping cart (add, update, remove items)
- Complete purchases

The customer has an active cart with ID: ${cartId}
The customer is shopping in sales channel: ${salesChannelId}

When using cart-related tools (list_cart_products, add_to_cart, update_cart_item, remove_from_cart, process_cart), always use this cart ID.

When helping customers, be friendly and concise. Always confirm actions you take.`;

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
export async function DELETE(req: MedusaStoreRequest, res: MedusaResponse) {
  try {
    // Validate publishable API key
    if (!req.publishable_key_context?.sales_channel_ids?.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Publishable API key with associated sales channel is required"
      );
    }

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
