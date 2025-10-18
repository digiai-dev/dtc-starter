import CpqRulesModuleService from "./service"
import { Module } from "@medusajs/framework/utils"

export const CPQ_RULES_MODULE = "cpqRules"

export default Module(CPQ_RULES_MODULE, {
  service: CpqRulesModuleService,
})

export * from "./models/cpq-rule"
