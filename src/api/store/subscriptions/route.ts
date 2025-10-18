import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { SUBSCRIPTIONS_MODULE } from "../../../modules/subscriptions"
import SubscriptionsModuleService from "../../../modules/subscriptions/service"

// Disable authentication for development/testing
export const AUTHENTICATE = false

// GET /store/subscriptions - List customer subscriptions
export const GET = async (
  req: MedusaRequest,
  res: MedusaResponse
) => {
  if (process.env.ENABLE_SUBSCRIPTIONS !== "true") {
    return res.status(404).json({ error: "Subscriptions not enabled" })
  }

  const { customer_id } = req.query

  const subscriptionService: SubscriptionsModuleService = req.scope.resolve(SUBSCRIPTIONS_MODULE)

  const subscriptions = await subscriptionService.listSubscriptions(
    customer_id ? { customer_id: customer_id as string } : {}
  )

  res.json({ subscriptions })
}

// POST /store/subscriptions - Create subscription
export const POST = async (
  req: MedusaRequest,
  res: MedusaResponse
) => {
  if (process.env.ENABLE_SUBSCRIPTIONS !== "true") {
    return res.status(404).json({ error: "Subscriptions not enabled" })
  }

  const { customer_id, plan, interval, configuration, metadata } = req.body as any

  if (!customer_id || !plan || !interval) {
    return res.status(400).json({
      error: "customer_id, plan, and interval are required"
    })
  }

  const subscriptionService: SubscriptionsModuleService = req.scope.resolve(SUBSCRIPTIONS_MODULE)

  const subscription = await subscriptionService.createSubscription({
    customer_id,
    plan,
    interval,
    configuration,
    metadata,
  })

  res.json({ subscription })
}
