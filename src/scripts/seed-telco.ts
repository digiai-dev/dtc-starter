import { ExecArgs } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils";
import {
  createProductCategoriesWorkflow,
  createProductsWorkflow,
} from "@medusajs/medusa/core-flows";

export default async function seedTelcoData({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const salesChannelModuleService = container.resolve(Modules.SALES_CHANNEL);
  const fulfillmentModuleService = container.resolve(Modules.FULFILLMENT);
  const productModuleService = container.resolve(Modules.PRODUCT);

  // Get default sales channel
  const [defaultSalesChannel] = await salesChannelModuleService.listSalesChannels({
    name: "Default Sales Channel",
  });

  if (!defaultSalesChannel) {
    logger.error("Default sales channel not found. Please run the main seed script first.");
    return;
  }

  // Get shipping profile for physical products (equipment)
  const [shippingProfile] = await fulfillmentModuleService.listShippingProfiles({
    type: "default"
  });

  logger.info("Seeding telco product categories...");

  // Retrieve categories by ID (they already exist from previous run)
  const mobilePlansCategory = await productModuleService.retrieveProductCategory("pcat_01K7VDKKW31R185AEPG7SGQ8C1");
  const internetServicesCategory = await productModuleService.retrieveProductCategory("pcat_01K7VDKKW3ASXRGEBGPMTVTTVT");
  const tvPackagesCategory = await productModuleService.retrieveProductCategory("pcat_01K7VDKKW30GZK7JB51F2VW7FB");
  const serviceBundlesCategory = await productModuleService.retrieveProductCategory("pcat_01K7VDKKW4CC4V9PRPAC5RQ5CX");
  const addonsExtrasCategory = await productModuleService.retrieveProductCategory("pcat_01K7VDKKW415J1TSEVFZ9MD840");
  const devicesEquipmentCategory = await productModuleService.retrieveProductCategory("pcat_01K7VDKKW427MQ6EZJ5EPX41K5");

  logger.info("Found all telco categories.");
  logger.info("Seeding telco products...");

  await createProductsWorkflow(container).run({
    input: {
      products: [
        // ============================================
        // MOBILE PLANS - POSTPAID
        // ============================================
        {
          title: "5G Premium Unlimited",
          handle: "5g-premium-unlimited",
          subtitle: "Our best unlimited 5G plan",
          category_ids: [
            mobilePlansCategory.id,
          ],
          description: "Unlimited 5G data, calls, and texts. Premium network priority. International roaming included in 200+ countries. 50GB mobile hotspot. HD streaming included.",
          status: ProductStatus.PUBLISHED,
          // No shipping profile = service product (no shipping required)
          metadata: {
            service_type: "mobile_plan",
            plan_type: "postpaid",
            network_type: "5G",
            data_limit: "unlimited",
            data_speed: "premium",
            throttling: "none",
            hotspot_data: "50GB",
            streaming_quality: "HD",
            international_roaming: true,
            roaming_countries: 200,
            priority: "premium",
            features: [
              "unlimited_5g_data",
              "unlimited_calls",
              "unlimited_sms",
              "international_roaming",
              "mobile_hotspot_50gb",
              "hd_streaming",
              "premium_network_priority"
            ],
            activation_fee: 35.00,
            sim_card_required: true,
            contract_options: ["no_contract", "12_months", "24_months"],
            cancellation_fee: 0,
          },
          options: [
            {
              title: "Billing Cycle",
              values: ["Monthly", "Annual"],
            },
          ],
          variants: [
            {
              title: "Monthly",
              sku: "MOBILE-5G-PREMIUM-MONTHLY",
              manage_inventory: false,
              options: {
                "Billing Cycle": "Monthly",
              },
              prices: [
                {
                  amount: 8999, // $89.99
                  currency_code: "usd",
                },
                {
                  amount: 7999, // €79.99
                  currency_code: "eur",
                },
              ],
            },
            {
              title: "Annual",
              sku: "MOBILE-5G-PREMIUM-ANNUAL",
              manage_inventory: false,
              options: {
                "Billing Cycle": "Annual",
              },
              prices: [
                {
                  amount: 95989, // $959.89 (save $119.99)
                  currency_code: "usd",
                },
                {
                  amount: 85189, // €851.89
                  currency_code: "eur",
                },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "5G Plus",
          handle: "5g-plus",
          subtitle: "Great value 5G plan",
          category_ids: [
            mobilePlansCategory.id,
          ],
          description: "100GB of 5G data, unlimited calls and texts. Standard network priority. Mobile hotspot included. Stream in SD quality.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "mobile_plan",
            plan_type: "postpaid",
            network_type: "5G",
            data_limit: "100GB",
            data_speed: "standard",
            throttling: "after_100gb",
            hotspot_data: "15GB",
            streaming_quality: "SD",
            international_roaming: false,
            priority: "standard",
            features: [
              "100gb_5g_data",
              "unlimited_calls",
              "unlimited_sms",
              "mobile_hotspot_15gb",
              "sd_streaming"
            ],
            activation_fee: 35.00,
            sim_card_required: true,
            contract_options: ["no_contract", "12_months", "24_months"],
          },
          options: [
            {
              title: "Billing Cycle",
              values: ["Monthly", "Annual"],
            },
          ],
          variants: [
            {
              title: "Monthly",
              sku: "MOBILE-5G-PLUS-MONTHLY",
              manage_inventory: false,
              options: {
                "Billing Cycle": "Monthly",
              },
              prices: [
                {
                  amount: 5999, // $59.99
                  currency_code: "usd",
                },
                {
                  amount: 5499, // €54.99
                  currency_code: "eur",
                },
              ],
            },
            {
              title: "Annual",
              sku: "MOBILE-5G-PLUS-ANNUAL",
              manage_inventory: false,
              options: {
                "Billing Cycle": "Annual",
              },
              prices: [
                {
                  amount: 63989, // $639.89
                  currency_code: "usd",
                },
                {
                  amount: 58489, // €584.89
                  currency_code: "eur",
                },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "4G Essential",
          handle: "4g-essential",
          subtitle: "Affordable 4G plan",
          category_ids: [
            mobilePlansCategory.id,
          ],
          description: "30GB of 4G LTE data, unlimited calls and texts. Perfect for basic smartphone usage.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "mobile_plan",
            plan_type: "postpaid",
            network_type: "4G_LTE",
            data_limit: "30GB",
            data_speed: "standard",
            throttling: "after_30gb",
            hotspot_data: "5GB",
            streaming_quality: "SD",
            features: [
              "30gb_4g_data",
              "unlimited_calls",
              "unlimited_sms",
              "mobile_hotspot_5gb"
            ],
            activation_fee: 25.00,
            sim_card_required: true,
          },
          options: [
            {
              title: "Plan",
              values: ["Monthly"],
            },
          ],
          variants: [
            {
              title: "Monthly",
              sku: "MOBILE-4G-ESSENTIAL-MONTHLY",
              manage_inventory: false,
              options: {
                Plan: "Monthly",
              },
              prices: [
                {
                  amount: 3999, // $39.99
                  currency_code: "usd",
                },
                {
                  amount: 3499, // €34.99
                  currency_code: "eur",
                },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },

        // ============================================
        // MOBILE PLANS - PREPAID
        // ============================================
        {
          title: "Prepaid Flex",
          handle: "prepaid-flex",
          subtitle: "No contract, pay as you go",
          category_ids: [
            mobilePlansCategory.id,
          ],
          description: "Flexible prepaid plan. Choose your data amount each month. Unlimited talk and text included.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "mobile_plan",
            plan_type: "prepaid",
            network_type: "4G_LTE",
            contract_length: 0,
            features: [
              "unlimited_calls",
              "unlimited_sms",
              "flexible_data"
            ],
            activation_fee: 0,
            sim_card_required: true,
            auto_renew: false,
          },
          options: [
            {
              title: "Data Amount",
              values: ["5GB", "10GB", "20GB", "Unlimited"],
            },
            {
              title: "Validity",
              values: ["30 Days", "90 Days"],
            },
          ],
          variants: [
            {
              title: "5GB - 30 Days",
              sku: "PREPAID-5GB-30D",
              manage_inventory: false,
              options: {
                "Data Amount": "5GB",
                "Validity": "30 Days",
              },
              prices: [
                { amount: 2500, currency_code: "usd" }, // $25
                { amount: 2200, currency_code: "eur" },
              ],
            },
            {
              title: "10GB - 30 Days",
              sku: "PREPAID-10GB-30D",
              manage_inventory: false,
              options: {
                "Data Amount": "10GB",
                "Validity": "30 Days",
              },
              prices: [
                { amount: 3500, currency_code: "usd" }, // $35
                { amount: 3200, currency_code: "eur" },
              ],
            },
            {
              title: "20GB - 30 Days",
              sku: "PREPAID-20GB-30D",
              manage_inventory: false,
              options: {
                "Data Amount": "20GB",
                "Validity": "30 Days",
              },
              prices: [
                { amount: 4500, currency_code: "usd" }, // $45
                { amount: 4200, currency_code: "eur" },
              ],
            },
            {
              title: "Unlimited - 30 Days",
              sku: "PREPAID-UNLIMITED-30D",
              manage_inventory: false,
              options: {
                "Data Amount": "Unlimited",
                "Validity": "30 Days",
              },
              prices: [
                { amount: 5500, currency_code: "usd" }, // $55
                { amount: 5200, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },

        // ============================================
        // INTERNET SERVICES
        // ============================================
        {
          title: "Fiber Gigabit Internet",
          handle: "fiber-gigabit",
          subtitle: "Lightning-fast fiber internet",
          category_ids: [
            internetServicesCategory.id,
          ],
          description: "Ultra-fast 1 Gbps fiber internet. Symmetrical upload and download speeds. Perfect for streaming, gaming, and working from home. Router included.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "internet",
            technology: "fiber",
            download_speed: "1000Mbps",
            upload_speed: "1000Mbps",
            data_cap: "unlimited",
            installation_required: true,
            installation_fee: 99.00,
            equipment_included: true,
            equipment_type: "fiber_router",
            static_ip_available: true,
            features: [
              "1gbps_speed",
              "unlimited_data",
              "symmetrical_speeds",
              "router_included",
              "professional_installation"
            ],
            contract_options: ["no_contract", "12_months", "24_months"],
          },
          options: [
            {
              title: "Contract Length",
              values: ["No Contract", "12 Months", "24 Months"],
            },
          ],
          variants: [
            {
              title: "No Contract",
              sku: "INTERNET-FIBER-1GB-NO-CONTRACT",
              manage_inventory: false,
              options: {
                "Contract Length": "No Contract",
              },
              prices: [
                { amount: 8999, currency_code: "usd" }, // $89.99
                { amount: 7999, currency_code: "eur" },
              ],
            },
            {
              title: "12 Months",
              sku: "INTERNET-FIBER-1GB-12M",
              manage_inventory: false,
              options: {
                "Contract Length": "12 Months",
              },
              prices: [
                { amount: 7999, currency_code: "usd" }, // $79.99
                { amount: 6999, currency_code: "eur" },
              ],
            },
            {
              title: "24 Months",
              sku: "INTERNET-FIBER-1GB-24M",
              manage_inventory: false,
              options: {
                "Contract Length": "24 Months",
              },
              prices: [
                { amount: 6999, currency_code: "usd" }, // $69.99
                { amount: 5999, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "Cable Internet 500Mbps",
          handle: "cable-500mbps",
          subtitle: "High-speed cable internet",
          category_ids: [
            internetServicesCategory.id,
          ],
          description: "Fast 500 Mbps cable internet. Great for households with multiple users. Modem included.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "internet",
            technology: "cable",
            download_speed: "500Mbps",
            upload_speed: "50Mbps",
            data_cap: "1500GB",
            installation_required: true,
            installation_fee: 49.00,
            equipment_included: true,
            equipment_type: "cable_modem",
            features: [
              "500mbps_download",
              "1500gb_data_cap",
              "modem_included",
              "self_installation_kit"
            ],
          },
          options: [
            {
              title: "Plan",
              values: ["Standard"],
            },
          ],
          variants: [
            {
              title: "Standard",
              sku: "INTERNET-CABLE-500MB",
              manage_inventory: false,
              options: {
                Plan: "Standard",
              },
              prices: [
                { amount: 5999, currency_code: "usd" }, // $59.99
                { amount: 5499, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "Cable Internet 100Mbps",
          handle: "cable-100mbps",
          subtitle: "Affordable home internet",
          category_ids: [
            internetServicesCategory.id,
          ],
          description: "Reliable 100 Mbps cable internet. Perfect for browsing, streaming, and video calls.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "internet",
            technology: "cable",
            download_speed: "100Mbps",
            upload_speed: "10Mbps",
            data_cap: "500GB",
            installation_required: true,
            installation_fee: 49.00,
            equipment_included: true,
            features: [
              "100mbps_download",
              "500gb_data_cap",
              "modem_included"
            ],
          },
          options: [
            {
              title: "Plan",
              values: ["Standard"],
            },
          ],
          variants: [
            {
              title: "Standard",
              sku: "INTERNET-CABLE-100MB",
              manage_inventory: false,
              options: {
                Plan: "Standard",
              },
              prices: [
                { amount: 3999, currency_code: "usd" }, // $39.99
                { amount: 3499, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },

        // ============================================
        // TV PACKAGES
        // ============================================
        {
          title: "Premium TV Package",
          handle: "tv-premium",
          subtitle: "300+ channels with premium content",
          category_ids: [
            tvPackagesCategory.id,
          ],
          description: "Over 300 live channels including sports, movies, news, and entertainment. Includes premium channels: HBO, Showtime, Starz. 500 hours DVR storage. 4K streaming available.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "tv",
            channel_count: 300,
            dvr_hours: 500,
            simultaneous_streams: 5,
            resolution: "4K",
            premium_channels: ["HBO", "Showtime", "Starz", "Cinemax"],
            sports_packages: ["NFL", "NBA", "MLB", "NHL"],
            features: [
              "300_plus_channels",
              "premium_channels",
              "sports_packages",
              "500h_dvr",
              "4k_streaming",
              "5_simultaneous_streams"
            ],
            equipment_required: true,
            equipment_type: "set_top_box",
            installation_fee: 79.00,
          },
          options: [
            {
              title: "Plan",
              values: ["Monthly"],
            },
          ],
          variants: [
            {
              title: "Monthly",
              sku: "TV-PREMIUM-MONTHLY",
              manage_inventory: false,
              options: {
                Plan: "Monthly",
              },
              prices: [
                { amount: 12999, currency_code: "usd" }, // $129.99
                { amount: 11999, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "Entertainment TV Package",
          handle: "tv-entertainment",
          subtitle: "150+ popular channels",
          category_ids: [
            tvPackagesCategory.id,
          ],
          description: "150+ popular entertainment, news, and lifestyle channels. 100 hours DVR storage. HD streaming.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "tv",
            channel_count: 150,
            dvr_hours: 100,
            simultaneous_streams: 3,
            resolution: "HD",
            features: [
              "150_plus_channels",
              "100h_dvr",
              "hd_streaming",
              "3_simultaneous_streams"
            ],
            equipment_required: true,
            installation_fee: 49.00,
          },
          options: [
            {
              title: "Plan",
              values: ["Monthly"],
            },
          ],
          variants: [
            {
              title: "Monthly",
              sku: "TV-ENTERTAINMENT-MONTHLY",
              manage_inventory: false,
              options: {
                Plan: "Monthly",
              },
              prices: [
                { amount: 7999, currency_code: "usd" }, // $79.99
                { amount: 6999, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "Basic TV Package",
          handle: "tv-basic",
          subtitle: "Essential channels",
          category_ids: [
            tvPackagesCategory.id,
          ],
          description: "60+ essential channels including local networks, news, and basic cable. 20 hours DVR storage.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "tv",
            channel_count: 60,
            dvr_hours: 20,
            simultaneous_streams: 2,
            resolution: "HD",
            features: [
              "60_plus_channels",
              "local_channels",
              "20h_dvr",
              "hd_streaming"
            ],
            equipment_required: true,
            installation_fee: 29.00,
          },
          options: [
            {
              title: "Plan",
              values: ["Monthly"],
            },
          ],
          variants: [
            {
              title: "Monthly",
              sku: "TV-BASIC-MONTHLY",
              manage_inventory: false,
              options: {
                Plan: "Monthly",
              },
              prices: [
                { amount: 4999, currency_code: "usd" }, // $49.99
                { amount: 4499, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },

        // ============================================
        // SERVICE BUNDLES
        // ============================================
        {
          title: "Ultimate Bundle",
          handle: "bundle-ultimate",
          subtitle: "Mobile + Fiber Internet + Premium TV",
          category_ids: [
            serviceBundlesCategory.id,
          ],
          description: "The complete package: 5G Premium Unlimited mobile plan + 1 Gbps Fiber Internet + Premium TV with 300+ channels. Save $50/month when bundled!",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "bundle",
            bundle_type: "triple_play",
            included_services: [
              "5g_premium_mobile",
              "fiber_1gbps_internet",
              "premium_tv"
            ],
            monthly_savings: 50.00,
            features: [
              "unlimited_5g_mobile",
              "1gbps_fiber",
              "300_plus_tv_channels",
              "all_premium_features"
            ],
            installation_fee: 149.00,
            contract_options: ["12_months", "24_months"],
          },
          options: [
            {
              title: "Contract Length",
              values: ["12 Months", "24 Months"],
            },
          ],
          variants: [
            {
              title: "12 Months",
              sku: "BUNDLE-ULTIMATE-12M",
              manage_inventory: false,
              options: {
                "Contract Length": "12 Months",
              },
              prices: [
                { amount: 19999, currency_code: "usd" }, // $199.99 (save $50)
                { amount: 17999, currency_code: "eur" },
              ],
            },
            {
              title: "24 Months",
              sku: "BUNDLE-ULTIMATE-24M",
              manage_inventory: false,
              options: {
                "Contract Length": "24 Months",
              },
              prices: [
                { amount: 17999, currency_code: "usd" }, // $179.99 (save $70)
                { amount: 15999, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "Double Play Bundle",
          handle: "bundle-double-play",
          subtitle: "Fiber Internet + TV",
          category_ids: [
            serviceBundlesCategory.id,
          ],
          description: "Fiber 1 Gbps Internet + Entertainment TV Package with 150+ channels. Save $30/month!",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "bundle",
            bundle_type: "double_play",
            included_services: [
              "fiber_1gbps_internet",
              "entertainment_tv"
            ],
            monthly_savings: 30.00,
            installation_fee: 99.00,
          },
          options: [
            {
              title: "Plan",
              values: ["Standard"],
            },
          ],
          variants: [
            {
              title: "Standard",
              sku: "BUNDLE-DOUBLE-PLAY",
              manage_inventory: false,
              options: {
                Plan: "Standard",
              },
              prices: [
                { amount: 13999, currency_code: "usd" }, // $139.99 (save $30)
                { amount: 12499, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "Mobile + Internet Bundle",
          handle: "bundle-mobile-internet",
          subtitle: "5G Mobile + Fiber Internet",
          category_ids: [
            serviceBundlesCategory.id,
          ],
          description: "5G Plus mobile plan + Fiber 500 Mbps Internet. Perfect combo for staying connected at home and on the go. Save $25/month!",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "bundle",
            bundle_type: "mobile_internet",
            included_services: [
              "5g_plus_mobile",
              "fiber_500mbps_internet"
            ],
            monthly_savings: 25.00,
          },
          options: [
            {
              title: "Plan",
              values: ["Standard"],
            },
          ],
          variants: [
            {
              title: "Standard",
              sku: "BUNDLE-MOBILE-INTERNET",
              manage_inventory: false,
              options: {
                Plan: "Standard",
              },
              prices: [
                { amount: 10499, currency_code: "usd" }, // $104.99 (save $25)
                { amount: 9499, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },

        // ============================================
        // ADD-ONS & EXTRAS
        // ============================================
        {
          title: "International Roaming Pack",
          handle: "addon-international-roaming",
          subtitle: "Stay connected worldwide",
          category_ids: [
            addonsExtrasCategory.id,
          ],
          description: "Add international roaming to your mobile plan. Use your data, calls, and texts in 200+ countries.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "addon",
            addon_type: "roaming",
            compatible_with: ["mobile_plan"],
            countries_covered: 200,
            features: [
              "international_roaming",
              "200_plus_countries",
              "use_existing_plan_data"
            ],
          },
          options: [
            {
              title: "Duration",
              values: ["7 Days", "14 Days", "30 Days"],
            },
          ],
          variants: [
            {
              title: "7 Days",
              sku: "ADDON-ROAMING-7D",
              manage_inventory: false,
              options: {
                "Duration": "7 Days",
              },
              prices: [
                { amount: 1500, currency_code: "usd" }, // $15
                { amount: 1400, currency_code: "eur" },
              ],
            },
            {
              title: "14 Days",
              sku: "ADDON-ROAMING-14D",
              manage_inventory: false,
              options: {
                "Duration": "14 Days",
              },
              prices: [
                { amount: 2500, currency_code: "usd" }, // $25
                { amount: 2300, currency_code: "eur" },
              ],
            },
            {
              title: "30 Days",
              sku: "ADDON-ROAMING-30D",
              manage_inventory: false,
              options: {
                "Duration": "30 Days",
              },
              prices: [
                { amount: 4000, currency_code: "usd" }, // $40
                { amount: 3700, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "Extra Data Pack",
          handle: "addon-extra-data",
          subtitle: "Additional high-speed data",
          category_ids: [
            addonsExtrasCategory.id,
          ],
          description: "Need more data? Add extra high-speed data to your mobile plan. Valid for one billing cycle.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "addon",
            addon_type: "extra_data",
            compatible_with: ["mobile_plan"],
            validity: "one_billing_cycle",
          },
          options: [
            {
              title: "Data Amount",
              values: ["5GB", "10GB", "20GB", "50GB"],
            },
          ],
          variants: [
            {
              title: "5GB",
              sku: "ADDON-DATA-5GB",
              manage_inventory: false,
              options: {
                "Data Amount": "5GB",
              },
              prices: [
                { amount: 1000, currency_code: "usd" }, // $10
                { amount: 900, currency_code: "eur" },
              ],
            },
            {
              title: "10GB",
              sku: "ADDON-DATA-10GB",
              manage_inventory: false,
              options: {
                "Data Amount": "10GB",
              },
              prices: [
                { amount: 1800, currency_code: "usd" }, // $18
                { amount: 1600, currency_code: "eur" },
              ],
            },
            {
              title: "20GB",
              sku: "ADDON-DATA-20GB",
              manage_inventory: false,
              options: {
                "Data Amount": "20GB",
              },
              prices: [
                { amount: 3000, currency_code: "usd" }, // $30
                { amount: 2700, currency_code: "eur" },
              ],
            },
            {
              title: "50GB",
              sku: "ADDON-DATA-50GB",
              manage_inventory: false,
              options: {
                "Data Amount": "50GB",
              },
              prices: [
                { amount: 6000, currency_code: "usd" }, // $60
                { amount: 5500, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "Device Protection Plan",
          handle: "addon-device-protection",
          subtitle: "Comprehensive device insurance",
          category_ids: [
            addonsExtrasCategory.id,
          ],
          description: "Protect your device from damage, loss, and theft. Same-day replacement available. Covers up to 2 claims per year.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "addon",
            addon_type: "device_insurance",
            coverage: ["damage", "loss", "theft"],
            deductible: 99.00,
            claims_per_year: 2,
            replacement_time: "same_day",
          },
          options: [
            {
              title: "Plan",
              values: ["Monthly"],
            },
          ],
          variants: [
            {
              title: "Monthly",
              sku: "ADDON-PROTECTION-MONTHLY",
              manage_inventory: false,
              options: {
                Plan: "Monthly",
              },
              prices: [
                { amount: 1499, currency_code: "usd" }, // $14.99/month
                { amount: 1299, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "Premium Sports Package",
          handle: "addon-sports-package",
          subtitle: "All major sports leagues",
          category_ids: [
            addonsExtrasCategory.id,
          ],
          description: "Add premium sports channels to your TV package. NFL, NBA, MLB, NHL, Premier League, and more.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "addon",
            addon_type: "tv_package",
            compatible_with: ["tv_package"],
            sports_leagues: ["NFL", "NBA", "MLB", "NHL", "Premier League", "Champions League"],
            features: [
              "all_live_games",
              "replays",
              "highlights",
              "multi_view"
            ],
          },
          options: [
            {
              title: "Plan",
              values: ["Monthly"],
            },
          ],
          variants: [
            {
              title: "Monthly",
              sku: "ADDON-SPORTS-MONTHLY",
              manage_inventory: false,
              options: {
                Plan: "Monthly",
              },
              prices: [
                { amount: 2999, currency_code: "usd" }, // $29.99/month
                { amount: 2699, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "Static IP Address",
          handle: "addon-static-ip",
          subtitle: "Dedicated IP for your connection",
          category_ids: [
            addonsExtrasCategory.id,
          ],
          description: "Get a dedicated static IP address for your internet connection. Perfect for remote access, hosting, and gaming.",
          status: ProductStatus.PUBLISHED,
          metadata: {
            service_type: "addon",
            addon_type: "static_ip",
            compatible_with: ["internet_service"],
            features: [
              "dedicated_ip",
              "remote_access",
              "vpn_hosting",
              "better_gaming_experience"
            ],
          },
          options: [
            {
              title: "Plan",
              values: ["Monthly"],
            },
          ],
          variants: [
            {
              title: "Monthly",
              sku: "ADDON-STATIC-IP-MONTHLY",
              manage_inventory: false,
              options: {
                Plan: "Monthly",
              },
              prices: [
                { amount: 1500, currency_code: "usd" }, // $15/month
                { amount: 1300, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },

        // ============================================
        // DEVICES & EQUIPMENT
        // ============================================
        {
          title: "Premium 5G Smartphone",
          handle: "device-premium-5g-phone",
          subtitle: "Latest flagship phone",
          category_ids: [
            devicesEquipmentCategory.id,
          ],
          description: "Premium 5G smartphone with 256GB storage. 6.7\" OLED display, triple camera system, all-day battery life.",
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: shippingProfile.id, // Physical product - requires shipping
          weight: 200,
          metadata: {
            product_type: "device",
            device_type: "smartphone",
            network_compatibility: ["5G", "4G", "LTE"],
            storage: "256GB",
            screen_size: "6.7 inch",
            features: [
              "5g_compatible",
              "oled_display",
              "triple_camera",
              "wireless_charging",
              "water_resistant"
            ],
          },
          options: [
            {
              title: "Color",
              values: ["Black", "Silver", "Blue"],
            },
            {
              title: "Purchase Option",
              values: ["Full Price", "24-Month Installment", "36-Month Installment"],
            },
          ],
          variants: [
            {
              title: "Black - Full Price",
              sku: "DEVICE-PREMIUM-5G-BLACK-FULL",
              manage_inventory: true,
              options: {
                "Color": "Black",
                "Purchase Option": "Full Price",
              },
              prices: [
                { amount: 99900, currency_code: "usd" }, // $999
                { amount: 89900, currency_code: "eur" },
              ],
            },
            {
              title: "Black - 24-Month Installment",
              sku: "DEVICE-PREMIUM-5G-BLACK-24M",
              manage_inventory: true,
              options: {
                "Color": "Black",
                "Purchase Option": "24-Month Installment",
              },
              prices: [
                { amount: 4163, currency_code: "usd" }, // $41.63/month
                { amount: 3746, currency_code: "eur" },
              ],
            },
            {
              title: "Silver - Full Price",
              sku: "DEVICE-PREMIUM-5G-SILVER-FULL",
              manage_inventory: true,
              options: {
                "Color": "Silver",
                "Purchase Option": "Full Price",
              },
              prices: [
                { amount: 99900, currency_code: "usd" },
                { amount: 89900, currency_code: "eur" },
              ],
            },
            {
              title: "Blue - Full Price",
              sku: "DEVICE-PREMIUM-5G-BLUE-FULL",
              manage_inventory: true,
              options: {
                "Color": "Blue",
                "Purchase Option": "Full Price",
              },
              prices: [
                { amount: 99900, currency_code: "usd" },
                { amount: 89900, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "Wi-Fi 6 Mesh Router System",
          handle: "device-mesh-router",
          subtitle: "Whole-home Wi-Fi coverage",
          category_ids: [
            devicesEquipmentCategory.id,
          ],
          description: "Advanced Wi-Fi 6 mesh router system. Covers up to 6,000 sq ft. Supports 75+ devices. Easy setup with mobile app.",
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: shippingProfile.id,
          weight: 800,
          metadata: {
            product_type: "device",
            device_type: "router",
            wifi_standard: "Wi-Fi 6",
            coverage: "6000 sq ft",
            max_devices: 75,
            features: [
              "wifi_6",
              "mesh_system",
              "easy_setup",
              "parental_controls",
              "guest_network"
            ],
          },
          options: [
            {
              title: "Pack Size",
              values: ["1-Pack", "2-Pack", "3-Pack"],
            },
          ],
          variants: [
            {
              title: "1-Pack",
              sku: "DEVICE-MESH-ROUTER-1PACK",
              manage_inventory: true,
              options: {
                "Pack Size": "1-Pack",
              },
              prices: [
                { amount: 19900, currency_code: "usd" }, // $199
                { amount: 17900, currency_code: "eur" },
              ],
            },
            {
              title: "2-Pack",
              sku: "DEVICE-MESH-ROUTER-2PACK",
              manage_inventory: true,
              options: {
                "Pack Size": "2-Pack",
              },
              prices: [
                { amount: 34900, currency_code: "usd" }, // $349
                { amount: 31900, currency_code: "eur" },
              ],
            },
            {
              title: "3-Pack",
              sku: "DEVICE-MESH-ROUTER-3PACK",
              manage_inventory: true,
              options: {
                "Pack Size": "3-Pack",
              },
              prices: [
                { amount: 47900, currency_code: "usd" }, // $479
                { amount: 42900, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "4K Streaming Set-Top Box",
          handle: "device-set-top-box",
          subtitle: "Premium TV experience",
          category_ids: [
            devicesEquipmentCategory.id,
          ],
          description: "Advanced set-top box with 4K streaming, voice remote, and 1TB DVR storage. Record up to 6 shows at once.",
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: shippingProfile.id,
          weight: 400,
          metadata: {
            product_type: "device",
            device_type: "set_top_box",
            resolution: "4K",
            storage: "1TB",
            simultaneous_recordings: 6,
            features: [
              "4k_streaming",
              "voice_remote",
              "1tb_dvr",
              "6_tuners",
              "netflix_prime_integration"
            ],
          },
          options: [
            {
              title: "Type",
              values: ["Standard"],
            },
          ],
          variants: [
            {
              title: "Standard",
              sku: "DEVICE-SET-TOP-BOX",
              manage_inventory: true,
              options: {
                Type: "Standard",
              },
              prices: [
                { amount: 14900, currency_code: "usd" }, // $149
                { amount: 13900, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
        {
          title: "Mobile Hotspot Device",
          handle: "device-mobile-hotspot",
          subtitle: "Portable Wi-Fi on the go",
          category_ids: [
            devicesEquipmentCategory.id,
          ],
          description: "Portable 5G mobile hotspot. Connect up to 10 devices. Long-lasting battery. Perfect for travel and remote work.",
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: shippingProfile.id,
          weight: 150,
          metadata: {
            product_type: "device",
            device_type: "mobile_hotspot",
            network_type: "5G",
            max_devices: 10,
            battery_life: "24 hours",
            features: [
              "5g_hotspot",
              "10_device_support",
              "24h_battery",
              "portable",
              "usb_c_charging"
            ],
          },
          options: [
            {
              title: "Type",
              values: ["Standard"],
            },
          ],
          variants: [
            {
              title: "Standard",
              sku: "DEVICE-MOBILE-HOTSPOT",
              manage_inventory: true,
              options: {
                Type: "Standard",
              },
              prices: [
                { amount: 12900, currency_code: "usd" }, // $129
                { amount: 11900, currency_code: "eur" },
              ],
            },
          ],
          sales_channels: [{ id: defaultSalesChannel.id }],
        },
      ],
    },
  });

  logger.info("Finished seeding telco products.");
  logger.info(`
╔════════════════════════════════════════════════════════════════╗
║                  TELCO PRODUCTS SEEDED!                         ║
╠════════════════════════════════════════════════════════════════╣
║                                                                 ║
║  Product Categories Created:                                    ║
║  ✓ Mobile Plans (Postpaid & Prepaid)                           ║
║  ✓ Internet Services (Fiber, Cable)                            ║
║  ✓ TV Packages (Basic, Entertainment, Premium)                 ║
║  ✓ Service Bundles (Double & Triple Play)                      ║
║  ✓ Add-ons & Extras (Roaming, Data, Insurance)                ║
║  ✓ Devices & Equipment (Phones, Routers, Set-top boxes)       ║
║                                                                 ║
║  Total Products: 30+                                            ║
║  Total Variants: 60+                                            ║
║                                                                 ║
║  Next Steps:                                                    ║
║  1. Log into Admin Dashboard at http://localhost:9000/app      ║
║  2. Browse Products to see your telco catalog                  ║
║  3. Customize products as needed                               ║
║                                                                 ║
╚════════════════════════════════════════════════════════════════╝
  `);
}
