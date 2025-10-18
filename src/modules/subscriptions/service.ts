import { MedusaService } from "@medusajs/framework/utils"
import { Subscription } from "./models/subscription"

class SubscriptionsModuleService extends MedusaService({
  Subscription,
}) {
  async createSubscription(data: {
    customer_id: string
    plan: string
    interval: "monthly" | "yearly"
    configuration?: any
    metadata?: any
  }) {
    const nextRenewal = new Date()
    if (data.interval === "monthly") {
      nextRenewal.setMonth(nextRenewal.getMonth() + 1)
    } else {
      nextRenewal.setFullYear(nextRenewal.getFullYear() + 1)
    }

    return await this.createSubscriptions({
      customer_id: data.customer_id,
      plan: data.plan,
      interval: data.interval,
      status: "active",
      next_renewal_at: nextRenewal,
      configuration: data.configuration,
      metadata: data.metadata,
    })
  }

  async cancelSubscription(subscriptionId: string) {
    return await this.updateSubscriptions(subscriptionId, {
      status: "canceled",
      canceled_at: new Date(),
    })
  }

  async resumeSubscription(subscriptionId: string) {
    return await this.updateSubscriptions(subscriptionId, {
      status: "active",
      canceled_at: null,
    })
  }

  async getDueForRenewal() {
    return await this.listSubscriptions({
      status: "active",
    })
    // Note: Filtering by date would require custom query
    // For MVP, we'll handle this in the scheduled job
  }

  async processRenewal(subscriptionId: string) {
    const subscription = await this.retrieveSubscription(subscriptionId)

    if (!subscription || subscription.status !== "active") {
      return { success: false, reason: "inactive" }
    }

    // Mock payment processing
    const paymentSuccess = true // In real app: call Stripe or payment provider

    if (paymentSuccess) {
      const nextRenewal = new Date(subscription.next_renewal_at)
      if (subscription.interval === "monthly") {
        nextRenewal.setMonth(nextRenewal.getMonth() + 1)
      } else {
        nextRenewal.setFullYear(nextRenewal.getFullYear() + 1)
      }

      await this.updateSubscriptions(subscriptionId, {
        next_renewal_at: nextRenewal,
        status: "active",
      })

      return { success: true, next_renewal: nextRenewal }
    } else {
      await this.updateSubscriptions(subscriptionId, {
        status: "payment_waiting",
      })

      return { success: false, reason: "payment_failed" }
    }
  }
}

export default SubscriptionsModuleService
