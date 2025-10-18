import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CPQ_RULES_MODULE } from "../../../modules/cpq-rules"
import CpqRulesModuleService from "../../../modules/cpq-rules/service"

type ValidateInput = {
  configuration: any
  context?: any
}

export const validateConfigurationStep = createStep(
  "validate-cpq-configuration",
  async ({ configuration, context = {} }: ValidateInput, { container }) => {
    const cpqRulesService: CpqRulesModuleService = container.resolve(CPQ_RULES_MODULE)

    const result = await cpqRulesService.evaluateRules(configuration, context)

    return new StepResponse(result)
  }
)
