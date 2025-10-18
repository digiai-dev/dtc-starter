import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { cpqPricePreviewWorkflow } from "../../../../workflows/cpq/price-preview"
import { SUBSCRIPTIONS_MODULE } from "../../../../modules/subscriptions"
import SubscriptionsModuleService from "../../../../modules/subscriptions/service"

// Disable authentication for development/testing
export const AUTHENTICATE = false

export const POST = async (
  req: MedusaRequest,
  res: MedusaResponse
) => {
  const { cart_id, configuration, subscription } = req.body as any

  if (!configuration) {
    return res.status(400).json({
      error: "configuration is required"
    })
  }

  // 1. Validate and get pricing
  const { result: priceResult } = await cpqPricePreviewWorkflow(req.scope).run({
    input: {
      configuration,
      currency: "usd",
    }
  })

  if (!priceResult.validation.valid) {
    return res.status(400).json({
      error: "Invalid configuration",
      validation: priceResult.validation,
    })
  }

  const cartService = req.scope.resolve(Modules.CART)
  const metadata = {
    cpq_configuration: configuration,
    cpq_price_breakdown: priceResult.priceBreakdown,
  }

  let cart: any

  if (cart_id) {
    try {
      cart = await cartService.updateCarts(cart_id, {
        metadata,
      })
    } catch (error: any) {
      const message = typeof error?.message === "string" ? error.message.toLowerCase() : ""
      const notFound = message.includes("not found") || message.includes("does not exist")

      if (!notFound) {
        throw error
      }
    }
  }

  if (!cart) {
    const currency = priceResult.priceBreakdown.currency?.toLowerCase() || "usd"
    cart = await cartService.createCarts({
      currency_code: currency,
      metadata,
    })
  }

  const cartId = cart.id

  let subscriptionId: string | undefined

  // 3. Create subscription if requested
  if (subscription?.enabled && process.env.ENABLE_SUBSCRIPTIONS === "true") {
    try {
      const subscriptionService: SubscriptionsModuleService = req.scope.resolve(SUBSCRIPTIONS_MODULE)

      const newSubscription = await subscriptionService.createSubscription({
        customer_id: cart.customer_id || "guest",
        plan: configuration.selectedBundle || "custom",
        interval: subscription.interval || "monthly",
        configuration,
        metadata: {
          cart_id: cartId,
        }
      })

      subscriptionId = newSubscription.id
    } catch (error) {
      console.error("Failed to create subscription:", error)
    }
  }

  res.json({
    cart_id: cartId,
    items_added: 1,
    subscription_created: !!subscriptionId,
    subscription_id: subscriptionId,
    price_breakdown: priceResult.priceBreakdown,
  })
}
