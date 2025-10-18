import { MedusaService } from "@medusajs/framework/utils"
import { CpqRule } from "./models/cpq-rule"

class CpqRulesModuleService extends MedusaService({
  CpqRule,
}) {
  // Additional custom methods can be added here
  async getActiveRules() {
    return await this.listCpqRules({
      active: true,
    }, {
      order: { priority: "DESC" }
    })
  }

  async evaluateRules(configuration: any, context: any = {}) {
    const rules = await this.getActiveRules()
    const applicableRules: any[] = []
    const errors: any[] = []

    for (const rule of rules) {
      const isApplicable = this.checkRuleConditions(rule.conditions as any[], configuration, context)

      if (isApplicable) {
        applicableRules.push(rule)

        // Check for "require" and "exclude" actions
        if (rule.action === "require" && !this.hasRequiredItem(configuration, rule.action_value)) {
          errors.push({
            field: rule.action_value,
            rule: rule.name,
            message: `${rule.name} is required`,
            dependency: rule.action_value,
          })
        } else if (rule.action === "exclude" && this.hasExcludedItem(configuration, rule.action_value)) {
          errors.push({
            field: rule.action_value,
            rule: rule.name,
            message: `${rule.name} conflicts with current selection`,
            dependency: rule.action_value,
          })
        }
      }
    }

    return {
      applicableRules,
      errors,
      valid: errors.length === 0,
    }
  }

  private checkRuleConditions(conditions: any[], configuration: any, context: any): boolean {
    if (!conditions || conditions.length === 0) return true

    return conditions.every(condition => {
      const fieldValue = this.getNestedValue(configuration, condition.field)
      return this.evaluateCondition(fieldValue, condition.operator, condition.value)
    })
  }

  private evaluateCondition(fieldValue: any, operator: string, targetValue: any): boolean {
    switch (operator) {
      case "eq": return fieldValue === targetValue
      case "neq": return fieldValue !== targetValue
      case "gt": return fieldValue > targetValue
      case "gte": return fieldValue >= targetValue
      case "lt": return fieldValue < targetValue
      case "lte": return fieldValue <= targetValue
      case "in": return Array.isArray(targetValue) && targetValue.includes(fieldValue)
      case "not_in": return Array.isArray(targetValue) && !targetValue.includes(fieldValue)
      default: return false
    }
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj)
  }

  private hasRequiredItem(configuration: any, itemId: string | null): boolean {
    if (!itemId) return true
    // Check if required item is in configuration
    return configuration?.options?.[itemId] === true ||
           configuration?.selectedBundle === itemId ||
           configuration?.options?.addons?.includes(itemId)
  }

  private hasExcludedItem(configuration: any, itemId: string | null): boolean {
    if (!itemId) return false
    // Check if excluded item is in configuration
    return configuration?.options?.[itemId] === true ||
           configuration?.selectedBundle === itemId ||
           configuration?.options?.addons?.includes(itemId)
  }
}

export default CpqRulesModuleService
