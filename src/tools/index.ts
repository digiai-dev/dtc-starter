import { z } from "zod";
import { Modules } from "@medusajs/framework/utils";
import {
  createCartWorkflow,
  addToCartWorkflow,
  updateLineItemInCartWorkflow,
  deleteLineItemsWorkflow,
  completeCartWorkflow,
} from "@medusajs/medusa/core-flows";
import { cpqPricePreviewWorkflow } from "../workflows/cpq/price-preview";
import { CPQ_RULES_MODULE } from "../modules/cpq-rules";
import { SUBSCRIPTIONS_MODULE } from "../modules/subscriptions";
import CpqRulesModuleService from "../modules/cpq-rules/service";
import SubscriptionsModuleService from "../modules/subscriptions/service";

// Tool schemas
export const toolSchemas = {
  list_products: z.object({
    search: z.string().optional().describe("Search query for product name"),
    limit: z.number().int().positive().optional().default(10).describe("Max products to return"),
    offset: z.number().int().nonnegative().optional().default(0).describe("Number to skip"),
  }),

  create_cart: z.object({
    region_id: z.string().optional().describe("Region ID for the cart"),
  }),

  list_cart_products: z.object({
    cartId: z.string().describe("Cart ID to retrieve"),
  }),

  add_to_cart: z.object({
    cartId: z.string().describe("Cart ID"),
    variantId: z.string().describe("Product variant ID to add"),
    quantity: z.number().int().positive().describe("Quantity to add"),
  }),

  update_cart_item: z.object({
    cartId: z.string().describe("Cart ID"),
    variantId: z.string().describe("Product variant ID to update"),
    quantity: z.number().int().positive().describe("New quantity"),
  }),

  remove_from_cart: z.object({
    cartId: z.string().describe("Cart ID"),
    variantId: z.string().describe("Product variant ID to remove"),
  }),

  process_cart: z.object({
    cartId: z.string().describe("Cart ID to checkout"),
  }),

  // CPQ Tools
  configure_cpq_product: z.object({
    internetSpeed: z.number().int().optional().describe("Internet speed in Mb/s: 300, 600, or 1000"),
    tvPackage: z.enum(["basic", "standard", "premium"]).optional().describe("TV package tier"),
    voipEnabled: z.boolean().optional().describe("Include VoIP phone service"),
    routerVoip: z.boolean().optional().describe("Include VoIP-capable router"),
    addons: z.array(z.string()).optional().describe("Premium addons like 'hbo' or 'sport'"),
    region: z.string().optional().describe("Customer region for regional discounts"),
  }),

  add_cpq_to_cart: z.object({
    cartId: z.string().describe("Cart ID"),
    internetSpeed: z.number().int().optional().describe("Internet speed in Mb/s"),
    tvPackage: z.enum(["basic", "standard", "premium"]).optional().describe("TV package"),
    voipEnabled: z.boolean().optional().describe("Include VoIP service"),
    routerVoip: z.boolean().optional().describe("Include VoIP router"),
    addons: z.array(z.string()).optional().describe("Premium addons"),
    region: z.string().optional().describe("Customer region"),
    createSubscription: z.boolean().optional().describe("Create recurring subscription"),
    subscriptionInterval: z.enum(["monthly", "yearly"]).optional().describe("Billing interval"),
  }),

  list_customer_subscriptions: z.object({
    customerId: z.string().optional().describe("Customer ID to filter subscriptions"),
  }),

  modify_subscription: z.object({
    subscriptionId: z.string().describe("Subscription ID to modify"),
    action: z.enum(["cancel", "resume"]).describe("Action to perform on subscription"),
  }),
};

// Tool definitions for Claude
export const toolDefinitions = [
  {
    name: "list_products",
    description: "Search and list products from the store. Returns product details including title, description, and variants.",
    input_schema: {
      type: "object" as const,
      properties: {
        search: {
          type: "string",
          description: "Search query to filter products by name or description",
        },
        limit: {
          type: "number",
          description: "Maximum number of products to return (default: 10)",
        },
        offset: {
          type: "number",
          description: "Number of products to skip for pagination (default: 0)",
        },
      },
    },
  },
  {
    name: "create_cart",
    description: "Create a new shopping cart for the customer. Returns cart ID that should be saved for future operations.",
    input_schema: {
      type: "object" as const,
      properties: {
        region_id: {
          type: "string",
          description: "Optional region ID for the cart",
        },
      },
    },
  },
  {
    name: "list_cart_products",
    description: "Retrieve all items in a shopping cart. Shows product details, quantities, and prices.",
    input_schema: {
      type: "object" as const,
      properties: {
        cartId: {
          type: "string",
          description: "The cart ID to retrieve items from",
        },
      },
      required: ["cartId"],
    },
  },
  {
    name: "add_to_cart",
    description: "Add a product variant to the shopping cart with specified quantity.",
    input_schema: {
      type: "object" as const,
      properties: {
        cartId: {
          type: "string",
          description: "The cart ID to add items to",
        },
        variantId: {
          type: "string",
          description: "The product variant ID to add",
        },
        quantity: {
          type: "number",
          description: "Quantity to add to cart",
        },
      },
      required: ["cartId", "variantId", "quantity"],
    },
  },
  {
    name: "update_cart_item",
    description: "Update the quantity of an item already in the cart.",
    input_schema: {
      type: "object" as const,
      properties: {
        cartId: {
          type: "string",
          description: "The cart ID",
        },
        variantId: {
          type: "string",
          description: "The product variant ID to update",
        },
        quantity: {
          type: "number",
          description: "New quantity for the item",
        },
      },
      required: ["cartId", "variantId", "quantity"],
    },
  },
  {
    name: "remove_from_cart",
    description: "Remove an item from the shopping cart.",
    input_schema: {
      type: "object" as const,
      properties: {
        cartId: {
          type: "string",
          description: "The cart ID",
        },
        variantId: {
          type: "string",
          description: "The product variant ID to remove",
        },
      },
      required: ["cartId", "variantId"],
    },
  },
  {
    name: "process_cart",
    description: "Complete the cart checkout process and create an order.",
    input_schema: {
      type: "object" as const,
      properties: {
        cartId: {
          type: "string",
          description: "The cart ID to process",
        },
      },
      required: ["cartId"],
    },
  },
  {
    name: "configure_cpq_product",
    description: "Configure a CPQ product bundle (Internet, TV, VoIP services). Validates configuration against business rules and returns pricing with applicable discounts. Use this to help customers build custom service bundles and see pricing before adding to cart.",
    input_schema: {
      type: "object" as const,
      properties: {
        internetSpeed: {
          type: "number",
          description: "Internet speed in Mb/s (300, 600, or 1000)",
        },
        tvPackage: {
          type: "string",
          description: "TV package tier: basic ($20), standard ($40), or premium ($70)",
        },
        voipEnabled: {
          type: "boolean",
          description: "Include VoIP phone service ($15/month)",
        },
        routerVoip: {
          type: "boolean",
          description: "Include VoIP-capable router ($50 one-time)",
        },
        addons: {
          type: "array",
          items: { type: "string" },
          description: "Premium addons: 'hbo' ($15), 'sport' ($20)",
        },
        region: {
          type: "string",
          description: "Customer region (e.g., 'region_a' for 5% discount)",
        },
      },
    },
  },
  {
    name: "add_cpq_to_cart",
    description: "Add a configured CPQ product bundle to the customer's cart. Optionally creates a subscription for recurring billing. Always validate configuration first with configure_cpq_product.",
    input_schema: {
      type: "object" as const,
      properties: {
        cartId: {
          type: "string",
          description: "The cart ID to add the bundle to",
        },
        internetSpeed: {
          type: "number",
          description: "Internet speed in Mb/s",
        },
        tvPackage: {
          type: "string",
          description: "TV package tier",
        },
        voipEnabled: {
          type: "boolean",
          description: "Include VoIP service",
        },
        routerVoip: {
          type: "boolean",
          description: "Include VoIP router",
        },
        addons: {
          type: "array",
          items: { type: "string" },
          description: "Premium addons",
        },
        region: {
          type: "string",
          description: "Customer region",
        },
        createSubscription: {
          type: "boolean",
          description: "Create recurring subscription (default: false)",
        },
        subscriptionInterval: {
          type: "string",
          description: "Billing interval: 'monthly' or 'yearly'",
        },
      },
      required: ["cartId"],
    },
  },
  {
    name: "list_customer_subscriptions",
    description: "List all subscriptions for a customer. Shows active, canceled, and pending subscriptions with billing details.",
    input_schema: {
      type: "object" as const,
      properties: {
        customerId: {
          type: "string",
          description: "Customer ID to filter subscriptions (optional)",
        },
      },
    },
  },
  {
    name: "modify_subscription",
    description: "Modify or cancel a customer subscription. Can cancel or resume a subscription.",
    input_schema: {
      type: "object" as const,
      properties: {
        subscriptionId: {
          type: "string",
          description: "The subscription ID to modify",
        },
        action: {
          type: "string",
          description: "Action to perform: 'cancel' or 'resume'",
        },
      },
      required: ["subscriptionId", "action"],
    },
  },
];

// Helper functions for CPQ
function generateSuggestions(result: any, config: any): string[] {
  const suggestions: string[] = [];

  const servicesCount = [
    config.internetSpeed,
    config.tvPackage,
    config.voipEnabled,
  ].filter(Boolean).length;

  // Suggest Triple Play discount
  if (servicesCount === 2 && !config.voipEnabled) {
    suggestions.push("Add VoIP service ($15/month) to qualify for 15% Triple Play discount!");
  }

  // Suggest router if VoIP enabled but no router
  if (config.voipEnabled && !config.routerVoip) {
    suggestions.push("VoIP service requires a VoIP router ($50 one-time)");
  }

  // Validation errors as suggestions
  if (result.validation && !result.validation.valid) {
    result.validation.errors?.forEach((err: string) => {
      suggestions.push(err);
    });
  }

  // Region discount suggestion
  if (!config.region && config.internetSpeed === 1000) {
    suggestions.push("Ask about regional discounts - you may qualify for Region A promo (10% off gigabit)");
  }

  return suggestions;
}

// Tool execution handlers
export async function executeTool(
  toolName: string,
  toolInput: any,
  scope: any
): Promise<any> {
  switch (toolName) {
    case "list_products": {
      const params = toolSchemas.list_products.parse(toolInput);
      const productModuleService = scope.resolve(Modules.PRODUCT);

      const filters: any = {};
      if (params.search) {
        filters.q = params.search;
      }

      const [products, count] = await productModuleService.listAndCountProducts(
        filters,
        {
          take: params.limit,
          skip: params.offset,
          relations: ["variants", "images"],
        }
      );

      return {
        products: products.map((p: any) => ({
          id: p.id,
          title: p.title,
          description: p.description,
          thumbnail: p.thumbnail,
          images: p.images?.map((img: any) => ({
            id: img.id,
            url: img.url,
          })) || [],
          variants: p.variants?.map((v: any) => ({
            id: v.id,
            title: v.title,
            sku: v.sku,
          })) || [],
        })),
        count,
      };
    }

    case "create_cart": {
      const params = toolSchemas.create_cart.parse(toolInput);
      const { result } = await createCartWorkflow(scope).run({
        input: {
          region_id: params.region_id,
          currency_code: "usd",
        },
      });

      return {
        cart_id: result.id,
        message: "Cart created successfully",
      };
    }

    case "list_cart_products": {
      const params = toolSchemas.list_cart_products.parse(toolInput);
      const cartModuleService = scope.resolve(Modules.CART);

      const cart = await cartModuleService.retrieveCart(params.cartId, {
        relations: ["items"],
      });

      return {
        cart_id: cart.id,
        items: cart.items?.map((item: any) => ({
          id: item.id,
          title: item.title,
          variant_id: item.variant_id,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          subtotal: item.subtotal,
        })) || [],
        subtotal: cart.subtotal,
        total: cart.total,
      };
    }

    case "add_to_cart": {
      const params = toolSchemas.add_to_cart.parse(toolInput);

      console.log("Adding to cart:", params);

      const { result } = await addToCartWorkflow(scope).run({
        input: {
          cart_id: params.cartId,
          items: [
            {
              variant_id: params.variantId,
              quantity: params.quantity,
            },
          ],
        },
      });

      return {
        message: "Item added to cart successfully",
        cart_id: params.cartId,
      };
    }

    case "update_cart_item": {
      const params = toolSchemas.update_cart_item.parse(toolInput);
      const cartModuleService = scope.resolve(Modules.CART);

      const cart = await cartModuleService.retrieveCart(params.cartId, {
        relations: ["items"],
      });

      const lineItem = cart.items?.find(
        (item: any) => item.variant_id === params.variantId
      );

      if (!lineItem) {
        throw new Error("Item not found in cart");
      }

      await updateLineItemInCartWorkflow(scope).run({
        input: {
          cart_id: params.cartId,
          item_id: lineItem.id,
          update: {
            quantity: params.quantity,
          },
        },
      });

      return {
        message: "Cart item updated successfully",
        cart_id: params.cartId,
      };
    }

    case "remove_from_cart": {
      const params = toolSchemas.remove_from_cart.parse(toolInput);
      const cartModuleService = scope.resolve(Modules.CART);

      const cart = await cartModuleService.retrieveCart(params.cartId, {
        relations: ["items"],
      });

      const lineItem = cart.items?.find(
        (item: any) => item.variant_id === params.variantId
      );

      if (!lineItem) {
        throw new Error("Item not found in cart");
      }

      await deleteLineItemsWorkflow(scope).run({
        input: {
          cart_id: params.cartId,
          ids: [lineItem.id],
        },
      });

      return {
        message: "Item removed from cart successfully",
        cart_id: params.cartId,
      };
    }

    case "process_cart": {
      const params = toolSchemas.process_cart.parse(toolInput);

      const { result } = await completeCartWorkflow(scope).run({
        input: {
          id: params.cartId,
        },
      });

      return {
        message: "Order created successfully",
        order_id: result.id,
      };
    }

    case "configure_cpq_product": {
      const params = toolSchemas.configure_cpq_product.parse(toolInput);

      const configuration = {
        options: {
          internetSpeed: params.internetSpeed,
          tvPackage: params.tvPackage,
          voipEnabled: params.voipEnabled,
          routerVoip: params.routerVoip,
          addons: params.addons,
        },
        region: params.region,
      };

      const { result } = await cpqPricePreviewWorkflow(scope).run({
        input: {
          configuration,
          currency: "usd",
          region: params.region,
        },
      });

      const suggestions = generateSuggestions(result, params);

      return {
        configuration,
        priceBreakdown: result.priceBreakdown,
        validation: result.validation,
        suggestions,
        message: result.validation.valid
          ? "Configuration is valid and ready to add to cart"
          : "Configuration has validation errors - see suggestions",
      };
    }

    case "add_cpq_to_cart": {
      const params = toolSchemas.add_cpq_to_cart.parse(toolInput);

      const configuration = {
        options: {
          internetSpeed: params.internetSpeed,
          tvPackage: params.tvPackage,
          voipEnabled: params.voipEnabled,
          routerVoip: params.routerVoip,
          addons: params.addons,
        },
        region: params.region,
      };

      // Validate configuration first
      const { result: priceResult } = await cpqPricePreviewWorkflow(scope).run({
        input: {
          configuration,
          currency: "usd",
          region: params.region,
        },
      });

      if (!priceResult.validation.valid) {
        return {
          error: "Invalid configuration",
          validation: priceResult.validation,
          message: "Cannot add to cart - configuration violates business rules",
        };
      }

      // Update cart with CPQ metadata
      const cartService = scope.resolve(Modules.CART);
      const metadata = {
        cpq_configuration: configuration,
        cpq_price_breakdown: priceResult.priceBreakdown,
      };

      await cartService.updateCarts(params.cartId, { metadata });

      let subscriptionId: string | undefined;

      // Create subscription if requested
      if (params.createSubscription && process.env.ENABLE_SUBSCRIPTIONS === "true") {
        try {
          const subscriptionService: SubscriptionsModuleService =
            scope.resolve(SUBSCRIPTIONS_MODULE);

          const cart = await cartService.retrieveCart(params.cartId);

          const newSubscription = await subscriptionService.createSubscription({
            customer_id: cart.customer_id || "guest",
            plan: configuration.options.tvPackage || "custom",
            interval: params.subscriptionInterval || "monthly",
            configuration,
            metadata: {
              cart_id: params.cartId,
            },
          });

          subscriptionId = newSubscription.id;
        } catch (error) {
          console.error("Failed to create subscription:", error);
        }
      }

      return {
        cart_id: params.cartId,
        items_added: 1,
        subscription_created: !!subscriptionId,
        subscription_id: subscriptionId,
        price_breakdown: priceResult.priceBreakdown,
        message: subscriptionId
          ? `CPQ bundle added to cart with ${params.subscriptionInterval || "monthly"} subscription`
          : "CPQ bundle added to cart successfully",
      };
    }

    case "list_customer_subscriptions": {
      const params = toolSchemas.list_customer_subscriptions.parse(toolInput);

      if (process.env.ENABLE_SUBSCRIPTIONS !== "true") {
        return {
          subscriptions: [],
          message: "Subscriptions feature is not enabled",
        };
      }

      const subscriptionService: SubscriptionsModuleService =
        scope.resolve(SUBSCRIPTIONS_MODULE);

      const filters = params.customerId ? { customer_id: params.customerId } : {};
      const subscriptions = await subscriptionService.listSubscriptions(filters);

      return {
        subscriptions: subscriptions.map((sub: any) => ({
          id: sub.id,
          status: sub.status,
          plan: sub.plan,
          interval: sub.interval,
          next_renewal_at: sub.next_renewal_at,
          configuration: sub.configuration,
          created_at: sub.created_at,
        })),
        count: subscriptions.length,
      };
    }

    case "modify_subscription": {
      const params = toolSchemas.modify_subscription.parse(toolInput);

      if (process.env.ENABLE_SUBSCRIPTIONS !== "true") {
        return {
          error: "Subscriptions feature is not enabled",
        };
      }

      const subscriptionService: SubscriptionsModuleService =
        scope.resolve(SUBSCRIPTIONS_MODULE);

      let result: any;

      if (params.action === "cancel") {
        result = await subscriptionService.cancelSubscription(params.subscriptionId);
      } else if (params.action === "resume") {
        result = await subscriptionService.resumeSubscription(params.subscriptionId);
      } else {
        throw new Error(`Unknown action: ${params.action}`);
      }

      return {
        subscription_id: params.subscriptionId,
        action_taken: params.action,
        new_status: result.status,
        message: `Subscription ${params.action}ed successfully`,
      };
    }

    default:
      throw new Error(`Unknown tool: ${toolName}`);
  }
}
