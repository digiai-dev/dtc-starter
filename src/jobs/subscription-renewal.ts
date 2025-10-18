import { MedusaContainer } from "@medusajs/framework/types"
import { SUBSCRIPTIONS_MODULE } from "../modules/subscriptions"
import SubscriptionsModuleService from "../modules/subscriptions/service"

export default async function subscriptionRenewalJob(container: MedusaContainer) {
  if (process.env.ENABLE_SUBSCRIPTIONS !== "true") {
    return
  }

  const logger = container.resolve("logger")
  const subscriptionService: SubscriptionsModuleService = container.resolve(SUBSCRIPTIONS_MODULE)

  logger.info("Starting subscription renewal job...")

  try {
    // Get all active subscriptions
    const subscriptions = await subscriptionService.listSubscriptions({
      status: "active",
    })

    const now = new Date()
    let processedCount = 0
    let successCount = 0
    let failedCount = 0

    for (const subscription of subscriptions) {
      // Check if due for renewal
      const dueDate = new Date(subscription.next_renewal_at)

      if (dueDate <= now) {
        processedCount++
        logger.info(`Processing renewal for subscription ${subscription.id}`)

        const result = await subscriptionService.processRenewal(subscription.id)

        if (result.success) {
          successCount++
          logger.info(`✓ Renewed subscription ${subscription.id} successfully. Next renewal: ${result.next_renewal}`)
        } else {
          failedCount++
          logger.warn(`✗ Failed to renew subscription ${subscription.id}. Reason: ${result.reason}`)
        }
      }
    }

    logger.info(`Subscription renewal job completed: ${processedCount} processed, ${successCount} succeeded, ${failedCount} failed`)
  } catch (error) {
    logger.error("Subscription renewal job failed:", error)
  }
}

export const config = {
  name: "subscription-renewal",
  // Run every day at midnight
  schedule: "0 0 * * *",
  // For testing: Run every minute
  // schedule: "* * * * *",
}
