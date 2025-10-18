import SubscriptionsModuleService from "./service"
import { Module } from "@medusajs/framework/utils"

export const SUBSCRIPTIONS_MODULE = "subscriptions"

export default Module(SUBSCRIPTIONS_MODULE, {
  service: SubscriptionsModuleService,
})

export * from "./models/subscription"
