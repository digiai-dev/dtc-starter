import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { Modules } from "@medusajs/framework/utils"

type CalculatePriceInput = {
  configuration: any
  currency: string
  region?: string
  customerId?: string
  applicableRules?: any[]
}

export const calculatePriceStep = createStep(
  "calculate-cpq-price",
  async ({ configuration, currency, region, customerId, applicableRules = [] }: CalculatePriceInput, { container }) => {
    const pricingService = container.resolve(Modules.PRICING)

    // Mock price calculation for MVP
    // In production, this would query actual product prices and apply rules

    let subtotal = 0
    let monthlyRecurring = 0
    let oneTimeSetup = 0

    // Example: Internet price based on speed
    if (configuration.options?.internetSpeed) {
      const speedPrices: Record<number, number> = {
        300: 50,
        600: 80,
        1000: 120,
      }
      monthlyRecurring += speedPrices[configuration.options.internetSpeed] || 0
    }

    // TV packages
    if (configuration.options?.tvPackage) {
      const tvPrices: Record<string, number> = {
        basic: 20,
        standard: 40,
        premium: 70,
      }
      monthlyRecurring += tvPrices[configuration.options.tvPackage] || 0
    }

    // VoIP
    if (configuration.options?.voipEnabled) {
      monthlyRecurring += 15
    }

    // Router (one-time)
    if (configuration.options?.routerVoip) {
      oneTimeSetup += 50
    }

    // Addons
    if (configuration.options?.addons) {
      const addonPrices: Record<string, number> = {
        hbo: 15,
        sport: 20,
      }
      configuration.options.addons.forEach((addon: string) => {
        monthlyRecurring += addonPrices[addon.toLowerCase()] || 0
      })
    }

    subtotal = monthlyRecurring + oneTimeSetup

    // Apply discounts
    let bundleDiscount = 0
    let regionDiscount = 0

    // Bundle discount (if multiple services)
    const servicesCount = [
      configuration.options?.internetSpeed,
      configuration.options?.tvPackage,
      configuration.options?.voipEnabled,
    ].filter(Boolean).length

    if (servicesCount >= 3) {
      bundleDiscount = monthlyRecurring * 0.15 // 15% Triple Play discount
    } else if (servicesCount >= 2) {
      bundleDiscount = monthlyRecurring * 0.10 // 10% Double Play discount
    }

    // Region discount (mock)
    if (region === "region_a") {
      regionDiscount = monthlyRecurring * 0.05
    }

    // Apply rule-based discounts
    applicableRules.forEach((rule: any) => {
      if (rule.action === "apply_discount" && rule.action_value) {
        const discountPercent = parseFloat(rule.action_value) / 100
        bundleDiscount += monthlyRecurring * discountPercent
      }
    })

    const totalDiscounts = bundleDiscount + regionDiscount
    const totalMonthly = monthlyRecurring - totalDiscounts
    const totalToday = oneTimeSetup + totalMonthly

    const priceBreakdown = {
      subtotal,
      monthlyRecurring,
      oneTimeSetup,
      discounts: {
        bundleDiscount,
        regionDiscount,
        total: totalDiscounts,
      },
      totalMonthly,
      totalToday,
      currency,
    }

    return new StepResponse(priceBreakdown)
  }
)
