import { MedusaContainer } from "@medusajs/framework/types"
import { CPQ_RULES_MODULE } from "../modules/cpq-rules"
import CpqRulesModuleService from "../modules/cpq-rules/service"

export default async function seedCpqRules(container: MedusaContainer) {
  const cpqRulesService: CpqRulesModuleService = container.resolve(CPQ_RULES_MODULE)
  const logger = container.resolve("logger")

  logger.info("Seeding CPQ Rules...")

  // Rule 1: TV Premium requires Internet >= 600
  await cpqRulesService.createCpqRules({
    name: "TV Premium requires fast internet",
    description: "TV Premium package requires Internet speed of at least 600 Mb/s",
    action: "require",
    action_value: "internetSpeed",
    conditions: [
      {
        field: "options.tvPackage",
        operator: "eq",
        value: "premium",
      },
    ],
    priority: 10,
    active: true,
    metadata: {
      min_speed: 600,
    },
  })

  // Rule 2: VoIP requires VoIP Router
  await cpqRulesService.createCpqRules({
    name: "VoIP requires VoIP Router",
    description: "Voice over IP service requires a VoIP-capable router",
    action: "require",
    action_value: "routerVoip",
    conditions: [
      {
        field: "options.voipEnabled",
        operator: "eq",
        value: true,
      },
    ],
    priority: 10,
    active: true,
  })

  // Rule 3: HBO Addon excludes TV Basic
  await cpqRulesService.createCpqRules({
    name: "HBO not available with Basic TV",
    description: "HBO addon is not compatible with Basic TV package",
    action: "exclude",
    action_value: "tvPackage",
    conditions: [
      {
        field: "options.tvPackage",
        operator: "eq",
        value: "basic",
      },
    ],
    priority: 5,
    active: true,
    metadata: {
      addon: "hbo",
    },
  })

  // Rule 4: Triple Play discount (Internet + TV + VoIP = 15% off)
  await cpqRulesService.createCpqRules({
    name: "Triple Play Discount",
    description: "15% discount when bundling Internet, TV, and VoIP",
    action: "apply_discount",
    action_value: "15",
    conditions: [],
    priority: 20,
    active: true,
    metadata: {
      type: "bundle",
      services_required: ["internet", "tv", "voip"],
    },
  })

  // Rule 5: Region A discount for 1000 Mb/s
  await cpqRulesService.createCpqRules({
    name: "Region A - Gigabit Promo",
    description: "10% discount on 1 Gb/s internet in Region A",
    action: "apply_discount",
    action_value: "10",
    conditions: [
      {
        field: "options.internetSpeed",
        operator: "eq",
        value: 1000,
      },
    ],
    priority: 15,
    active: true,
    metadata: {
      region: "region_a",
    },
  })

  logger.info("✓ CPQ Rules seeded successfully!")
}
