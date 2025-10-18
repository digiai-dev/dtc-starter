import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import Anthropic from "@anthropic-ai/sdk";
import { toolDefinitions, executeTool } from "../../../tools";
import { Modules } from "@medusajs/framework/utils";
import { createCartWorkflow } from "@medusajs/medusa/core-flows";
import { textToSpeech } from "../../../services/elevenlabs";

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

    // System prompt - inform Claude about the cart ID
    const systemPrompt = `You are a helpful shopping assistant for an e-commerce store. You can help customers:
- Browse and search for products
- Manage their shopping cart (add, update, remove items)
- Complete purchases

The customer has an active cart with ID: ${cartId}

When using cart-related tools (list_cart_products, add_to_cart, update_cart_item, remove_from_cart, process_cart), always use this cart ID.
When order is created, tell only message exactly "Order created successfully" to user, do NOT tell anything else.

If you cant find a product the customer is looking for, list all products and suggest the most relevant ones.

When showing product, always provide link to product on page and image link.
Use standard markdown format:
- Clickable product images: [![Product name](image_url)](product_url)
- Links: [Product name](product_url)
- Images only (if no link): ![Product name](image_url)

When helping customers, be friendly and concise. Always confirm actions you take.

Never lie, if you dont know the answer, say "I am not sure about that". If u didnt use a tool, dont say you did.`;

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

    // Check if voice response is requested
    const voiceEnabled = req.query?.voice === "true";
    let audioFileName: string | undefined;

    if (voiceEnabled && finalResponse) {
      try {
        console.log("Generating voice response...");
        audioFileName = await textToSpeech(finalResponse);
        console.log("Voice response generated:", audioFileName);
      } catch (error) {
        console.error("Failed to generate voice response:", error);
        // Don't fail the request if TTS fails, just omit audioUrl
      }
    }

    return res.json({
      response: finalResponse,
      cartId: cartId,
      audioFileName: audioFileName, // Return just the filename, frontend constructs URL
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
