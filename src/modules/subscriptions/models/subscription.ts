import { model } from "@medusajs/framework/utils"

export const Subscription = model.define("subscription", {
  id: model.id().primaryKey(),
  customer_id: model.text(),

  // Subscription status
  status: model.enum([
    "active",
    "payment_waiting",
    "canceled",
    "expired",
    "on_hold"
  ]).default("active"),

  // Plan and interval
  plan: model.text(),
  interval: model.enum(["monthly", "yearly"]),

  // Renewal tracking
  next_renewal_at: model.dateTime(),
  canceled_at: model.dateTime().nullable(),

  // Configuration snapshot (what user ordered)
  configuration: model.json().nullable(),

  // Payment provider data (for mock or real integration)
  payment_provider_data: model.json().nullable(),

  // Metadata
  metadata: model.json().nullable(),
})
