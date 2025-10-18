import { z } from "zod";
import { Modules } from "@medusajs/framework/utils";
import {
  createCartWorkflow,
  addToCartWorkflow,
  updateLineItemInCartWorkflow,
  deleteLineItemsWorkflow,
  completeCartWorkflow,
} from "@medusajs/medusa/core-flows";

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
];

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
          url: `/products/${p.handle}`,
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

    default:
      throw new Error(`Unknown tool: ${toolName}`);
  }
}
