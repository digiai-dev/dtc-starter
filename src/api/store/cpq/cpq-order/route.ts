import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"

export const AUTHENTICATE = false

export const POST = async (
  req: MedusaRequest,
  res: MedusaResponse
) => {
  const { cart_id: cartId, email } = (req.body ?? {}) as any

  if (!cartId) {
    return res.status(400).json({
      error: "cart_id is required",
    })
  }

  const cartService = req.scope.resolve(Modules.CART)

  let cart: any
  try {
    cart = await cartService.retrieveCart(cartId, {
      select: ["id", "metadata", "currency_code", "email"],
    })
  } catch {
    return res.status(404).json({
      error: `Cart ${cartId} not found`,
    })
  }

  const metadata = cart?.metadata ?? {}
  const configuration = metadata.cpq_configuration
  const priceBreakdown = metadata.cpq_price_breakdown

  if (!configuration || !priceBreakdown) {
    return res.status(400).json({
      error: "CPQ configuration not found on cart metadata",
    })
  }

  if (metadata.cpq_order_id) {
    return res.json({
      cart_id: cartId,
      order_id: metadata.cpq_order_id,
      already_submitted: true,
    })
  }

  const currency =
    (cart.currency_code || priceBreakdown.currency || "usd").toLowerCase()

  const unitTotalRaw =
    Number(priceBreakdown.totalToday ?? priceBreakdown.totalMonthly ?? priceBreakdown.subtotal ?? 0)
  const unitPrice = Number.isFinite(unitTotalRaw)
    ? Number(Math.max(0, unitTotalRaw).toFixed(2))
    : 0

  const orderService = req.scope.resolve(Modules.ORDER)

  const order = await orderService.createOrders({
    currency_code: currency,
    email: email || cart.email || undefined,
    items: [
      {
        title: "Telecom CPQ konfiguracja",
        quantity: 1,
        unit_price: unitPrice,
        requires_shipping: false,
        metadata: {
          cpq_configuration: configuration,
          cpq_price_breakdown: priceBreakdown,
          cpq_cart_id: cartId,
        },
      },
    ],
    metadata: {
      cpq_configuration: configuration,
      cpq_price_breakdown: priceBreakdown,
      cpq_cart_id: cartId,
    },
  })

  await cartService.updateCarts(cartId, {
    metadata: {
      ...metadata,
      cpq_order_id: order.id,
      cpq_submitted_at: new Date().toISOString(),
    },
  })

  return res.json({
    cart_id: cartId,
    order_id: order.id,
  })
}
