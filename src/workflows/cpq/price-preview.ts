import { createWorkflow, WorkflowResponse, transform } from "@medusajs/framework/workflows-sdk"
import { validateConfigurationStep } from "./steps/validate-configuration"
import { calculatePriceStep } from "./steps/calculate-price"

type PricePreviewInput = {
  configuration: any
  currency?: string
  region?: string
  customerId?: string
}

export const cpqPricePreviewWorkflow = createWorkflow(
  "cpq-price-preview",
  (input: PricePreviewInput) => {
    // Step 1: Validate configuration
    const validation = validateConfigurationStep({
      configuration: input.configuration,
      context: {
        customerId: input.customerId,
        region: input.region,
      },
    })

    // Step 2: Calculate price (even if invalid, for preview purposes)
    const priceBreakdown = calculatePriceStep({
      configuration: input.configuration,
      currency: input.currency || "usd",
      region: input.region,
      customerId: input.customerId,
      applicableRules: validation.applicableRules,
    })

    const result = transform({ priceBreakdown, validation }, (data) => ({
      priceBreakdown: data.priceBreakdown,
      validation: data.validation,
      applicableRules: (data.validation.applicableRules || []).map((r: any) => r.id),
    }))

    return new WorkflowResponse(result)
  }
)
