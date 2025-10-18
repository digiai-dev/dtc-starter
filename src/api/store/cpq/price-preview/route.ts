import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { cpqPricePreviewWorkflow } from "../../../../workflows/cpq/price-preview"

// Disable authentication for development/testing
export const AUTHENTICATE = false

export const POST = async (
  req: MedusaRequest,
  res: MedusaResponse
) => {
  const { configuration, currency, region, customer_id } = req.body as any

  if (!configuration) {
    return res.status(400).json({
      error: "Configuration is required"
    })
  }

  const { result } = await cpqPricePreviewWorkflow(req.scope).run({
    input: {
      configuration,
      currency: currency || "usd",
      region,
      customerId: customer_id,
    }
  })

  res.json(result)
}
