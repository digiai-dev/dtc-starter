import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { SUBSCRIPTIONS_MODULE } from "../../../../../modules/subscriptions"
import SubscriptionsModuleService from "../../../../../modules/subscriptions/service"

// Disable authentication for development/testing
export const AUTHENTICATE = false

export const POST = async (
  req: MedusaRequest,
  res: MedusaResponse
) => {
  if (process.env.ENABLE_SUBSCRIPTIONS !== "true") {
    return res.status(404).json({ error: "Subscriptions not enabled" })
  }

  const { id } = req.params

  const subscriptionService: SubscriptionsModuleService = req.scope.resolve(SUBSCRIPTIONS_MODULE)

  const subscription = await subscriptionService.cancelSubscription(id)

  res.json({ subscription })
}
