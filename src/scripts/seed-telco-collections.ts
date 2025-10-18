import { ExecArgs } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils";
import {
  createCollectionsWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows";

export default async function seedTelcoCollections({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const productModuleService = container.resolve(Modules.PRODUCT);

  logger.info("Seeding telco collections...");

  // Create collections
  const { result: collections } = await createCollectionsWorkflow(container).run({
    input: {
      collections: [
        // ============================================
        // MARKETING & PROMOTIONAL COLLECTIONS
        // ============================================
        {
          title: "New Customer Specials",
          handle: "new-customer-specials",
          metadata: {
            description: "Exclusive offers for new customers",
            collection_type: "promotional",
            priority: 1,
            badge: "New Customer",
            badge_color: "#10b981",
          },
        },
        {
          title: "Limited Time Offers",
          handle: "limited-time-offers",
          metadata: {
            description: "Don't miss out on these time-sensitive deals",
            collection_type: "promotional",
            priority: 2,
            badge: "Limited Time",
            badge_color: "#ef4444",
            expires_at: "2025-12-31",
          },
        },
        {
          title: "Best Value Plans",
          handle: "best-value-plans",
          metadata: {
            description: "Get the most bang for your buck",
            collection_type: "curated",
            priority: 3,
            badge: "Best Value",
            badge_color: "#f59e0b",
          },
        },
        {
          title: "Most Popular",
          handle: "most-popular",
          metadata: {
            description: "Our customers' favorite plans",
            collection_type: "curated",
            priority: 4,
            badge: "Popular",
            badge_color: "#8b5cf6",
          },
        },
        {
          title: "Featured This Month",
          handle: "featured-this-month",
          metadata: {
            description: "Handpicked selections for this month",
            collection_type: "featured",
            priority: 5,
            rotation: "monthly",
          },
        },

        // ============================================
        // CUSTOMER SEGMENT COLLECTIONS
        // ============================================
        {
          title: "Family Plans",
          handle: "family-plans",
          metadata: {
            description: "Perfect for families with multiple users",
            collection_type: "segment",
            target_audience: "families",
            features: ["multi_line_discount", "parental_controls", "shared_data"],
          },
        },
        {
          title: "Business Solutions",
          handle: "business-solutions",
          metadata: {
            description: "Professional-grade services for businesses",
            collection_type: "segment",
            target_audience: "business",
            features: ["static_ip", "priority_support", "business_pricing"],
          },
        },
        {
          title: "Student & Senior Discounts",
          handle: "student-senior-discounts",
          metadata: {
            description: "Special pricing for students and seniors",
            collection_type: "segment",
            target_audience: "students_seniors",
            discount_type: "demographic",
            verification_required: true,
          },
        },
        {
          title: "Remote Worker Essentials",
          handle: "remote-worker-essentials",
          metadata: {
            description: "Reliable connectivity for work-from-home",
            collection_type: "segment",
            target_audience: "remote_workers",
            features: ["high_speed", "low_latency", "unlimited_data"],
          },
        },
        {
          title: "Gaming & Streaming",
          handle: "gaming-streaming",
          metadata: {
            description: "Low latency, high speed for gamers and streamers",
            collection_type: "segment",
            target_audience: "gamers",
            features: ["low_latency", "high_speed", "no_throttling", "4k_streaming"],
          },
        },

        // ============================================
        // TECHNOLOGY COLLECTIONS
        // ============================================
        {
          title: "5G Ready",
          handle: "5g-ready",
          metadata: {
            description: "Next-generation 5G services",
            collection_type: "technology",
            network_type: "5G",
            features: ["ultra_fast", "low_latency", "future_proof"],
          },
        },
        {
          title: "Fiber Internet",
          handle: "fiber-internet",
          metadata: {
            description: "Lightning-fast fiber optic connections",
            collection_type: "technology",
            technology: "fiber",
            features: ["symmetrical_speeds", "gigabit_capable", "future_proof"],
          },
        },
        {
          title: "Unlimited Everything",
          handle: "unlimited-everything",
          metadata: {
            description: "No limits, no worries",
            collection_type: "feature",
            features: ["unlimited_data", "unlimited_calls", "unlimited_texts"],
          },
        },
        {
          title: "4K & HD Streaming",
          handle: "4k-hd-streaming",
          metadata: {
            description: "Perfect for streaming your favorite shows",
            collection_type: "feature",
            features: ["4k_streaming", "hd_streaming", "high_speed"],
          },
        },

        // ============================================
        // BUNDLE COLLECTIONS
        // ============================================
        {
          title: "Triple Play Deals",
          handle: "triple-play-deals",
          metadata: {
            description: "Mobile + Internet + TV bundles",
            collection_type: "bundle",
            bundle_type: "triple_play",
            services_included: ["mobile", "internet", "tv"],
            savings: "up to $50/month",
          },
        },
        {
          title: "Double Savings",
          handle: "double-savings",
          metadata: {
            description: "Two services, one great price",
            collection_type: "bundle",
            bundle_type: "double_play",
            services_included: ["any_two_services"],
            savings: "up to $30/month",
          },
        },
        {
          title: "Complete Home Solutions",
          handle: "complete-home-solutions",
          metadata: {
            description: "Everything you need for a connected home",
            collection_type: "bundle",
            bundle_type: "home_package",
            services_included: ["internet", "tv", "smart_home"],
          },
        },
        {
          title: "Mobile + Internet Combos",
          handle: "mobile-internet-combos",
          metadata: {
            description: "Stay connected everywhere",
            collection_type: "bundle",
            bundle_type: "mobile_internet",
            services_included: ["mobile", "internet"],
            savings: "up to $25/month",
          },
        },

        // ============================================
        // EQUIPMENT & DEVICE COLLECTIONS
        // ============================================
        {
          title: "Latest 5G Devices",
          handle: "latest-5g-devices",
          metadata: {
            description: "Newest smartphones and hotspots",
            collection_type: "equipment",
            device_type: "mobile_devices",
            features: ["5g_compatible", "latest_models"],
          },
        },
        {
          title: "Smart Home Equipment",
          handle: "smart-home-equipment",
          metadata: {
            description: "Routers, mesh systems, and smart devices",
            collection_type: "equipment",
            device_type: "home_equipment",
            features: ["wifi_6", "mesh_capable", "smart_home_ready"],
          },
        },
        {
          title: "Bundle with Device",
          handle: "bundle-with-device",
          metadata: {
            description: "Get a device when you sign up",
            collection_type: "promotional",
            offer_type: "device_bundle",
            features: ["free_device", "discounted_device"],
          },
        },

        // ============================================
        // ADD-ON COLLECTIONS
        // ============================================
        {
          title: "International Travelers",
          handle: "international-travelers",
          metadata: {
            description: "Stay connected while traveling abroad",
            collection_type: "addon",
            addon_type: "travel",
            features: ["international_roaming", "travel_packs"],
          },
        },
        {
          title: "Premium Add-ons",
          handle: "premium-add-ons",
          metadata: {
            description: "Enhance your service with premium features",
            collection_type: "addon",
            addon_type: "premium",
            features: ["device_protection", "sports_packages", "static_ip"],
          },
        },

        // ============================================
        // SEASONAL COLLECTIONS
        // ============================================
        {
          title: "Back to School",
          handle: "back-to-school",
          metadata: {
            description: "Special offers for students",
            collection_type: "seasonal",
            season: "back_to_school",
            active_months: ["august", "september"],
            target_audience: "students",
          },
        },
        {
          title: "Holiday Specials",
          handle: "holiday-specials",
          metadata: {
            description: "Amazing deals for the holiday season",
            collection_type: "seasonal",
            season: "holidays",
            active_months: ["november", "december"],
          },
        },
        {
          title: "Summer Travel Essentials",
          handle: "summer-travel-essentials",
          metadata: {
            description: "Stay connected during summer travels",
            collection_type: "seasonal",
            season: "summer",
            active_months: ["june", "july", "august"],
            features: ["international_roaming", "mobile_hotspot"],
          },
        },
      ],
    },
  });

  logger.info(`Created ${collections.length} collections.`);

  // Now assign products to collections
  logger.info("Assigning products to collections...");

  // Get all products
  const allProducts = await productModuleService.listProducts();

  // Helper function to find products by handle
  const findProductsByHandle = (handles: string[]) => {
    return allProducts.filter((p: any) => handles.includes(p.handle));
  };

  // Helper function to find products by metadata
  const findProductsByMetadata = (key: string, value: any) => {
    return allProducts.filter((p: any) => p.metadata?.[key] === value);
  };

  // Helper function to find collection by handle
  const findCollection = (handle: string) => {
    return collections.find((c) => c.handle === handle);
  };

  // ============================================
  // ASSIGN PRODUCTS TO COLLECTIONS
  // ============================================

  // New Customer Specials - Entry-level and mid-tier plans
  const newCustomerCollection = findCollection("new-customer-specials");
  if (newCustomerCollection) {
    const products = findProductsByHandle([
      "4g-essential",
      "prepaid-flex",
      "cable-100mbps",
      "tv-basic",
      "bundle-mobile-internet",
    ]);
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: newCustomerCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to New Customer Specials`);
  }

  // Best Value Plans - Mid-tier offerings
  const bestValueCollection = findCollection("best-value-plans");
  if (bestValueCollection) {
    const products = findProductsByHandle([
      "5g-plus",
      "cable-500mbps",
      "tv-entertainment",
      "bundle-double-play",
    ]);
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: bestValueCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to Best Value Plans`);
  }

  // Most Popular - Premium and popular plans
  const mostPopularCollection = findCollection("most-popular");
  if (mostPopularCollection) {
    const products = findProductsByHandle([
      "5g-premium-unlimited",
      "fiber-gigabit",
      "tv-premium",
      "bundle-ultimate",
    ]);
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: mostPopularCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to Most Popular`);
  }

  // 5G Ready - All 5G products
  const fiveGCollection = findCollection("5g-ready");
  if (fiveGCollection) {
    const products = findProductsByMetadata("network_type", "5G");
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: fiveGCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to 5G Ready`);
  }

  // Fiber Internet - All fiber products
  const fiberCollection = findCollection("fiber-internet");
  if (fiberCollection) {
    const products = findProductsByMetadata("technology", "fiber");
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: fiberCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to Fiber Internet`);
  }

  // Unlimited Everything
  const unlimitedCollection = findCollection("unlimited-everything");
  if (unlimitedCollection) {
    const products = findProductsByHandle([
      "5g-premium-unlimited",
      "prepaid-flex", // unlimited variant
    ]);
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: unlimitedCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to Unlimited Everything`);
  }

  // Triple Play Deals
  const triplePlayCollection = findCollection("triple-play-deals");
  if (triplePlayCollection) {
    const products = findProductsByMetadata("bundle_type", "triple_play");
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: triplePlayCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to Triple Play Deals`);
  }

  // Double Savings
  const doubleSavingsCollection = findCollection("double-savings");
  if (doubleSavingsCollection) {
    const products = findProductsByMetadata("bundle_type", "double_play");
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: doubleSavingsCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to Double Savings`);
  }

  // Mobile + Internet Combos
  const mobileInternetCollection = findCollection("mobile-internet-combos");
  if (mobileInternetCollection) {
    const products = findProductsByMetadata("bundle_type", "mobile_internet");
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: mobileInternetCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to Mobile + Internet Combos`);
  }

  // Latest 5G Devices
  const devicesCollection = findCollection("latest-5g-devices");
  if (devicesCollection) {
    const products = findProductsByHandle([
      "device-premium-5g-phone",
      "device-mobile-hotspot",
    ]);
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: devicesCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to Latest 5G Devices`);
  }

  // Smart Home Equipment
  const smartHomeCollection = findCollection("smart-home-equipment");
  if (smartHomeCollection) {
    const products = findProductsByHandle([
      "device-mesh-router",
      "device-set-top-box",
    ]);
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: smartHomeCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to Smart Home Equipment`);
  }

  // International Travelers
  const travelersCollection = findCollection("international-travelers");
  if (travelersCollection) {
    const products = findProductsByHandle([
      "addon-international-roaming",
      "5g-premium-unlimited", // includes international roaming
    ]);
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: travelersCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to International Travelers`);
  }

  // Premium Add-ons
  const premiumAddonsCollection = findCollection("premium-add-ons");
  if (premiumAddonsCollection) {
    const products = findProductsByHandle([
      "addon-device-protection",
      "addon-sports-package",
      "addon-static-ip",
    ]);
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: premiumAddonsCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to Premium Add-ons`);
  }

  // Gaming & Streaming
  const gamingCollection = findCollection("gaming-streaming");
  if (gamingCollection) {
    const products = findProductsByHandle([
      "fiber-gigabit",
      "5g-premium-unlimited",
      "tv-premium",
      "addon-static-ip",
    ]);
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: gamingCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to Gaming & Streaming`);
  }

  // Remote Worker Essentials
  const remoteWorkerCollection = findCollection("remote-worker-essentials");
  if (remoteWorkerCollection) {
    const products = findProductsByHandle([
      "fiber-gigabit",
      "cable-500mbps",
      "5g-plus",
      "device-mobile-hotspot",
      "addon-static-ip",
    ]);
    for (const product of products) {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            collection_id: remoteWorkerCollection.id,
          },
        },
      });
    }
    logger.info(`Assigned ${products.length} products to Remote Worker Essentials`);
  }

  logger.info("Finished seeding telco collections.");
  logger.info(`
╔════════════════════════════════════════════════════════════════╗
║              TELCO COLLECTIONS SEEDED!                          ║
╠════════════════════════════════════════════════════════════════╣
║                                                                 ║
║  Collections Created: ${collections.length.toString().padEnd(46)}║
║                                                                 ║
║  Collection Types:                                              ║
║  ✓ Marketing & Promotional (5)                                 ║
║  ✓ Customer Segments (5)                                       ║
║  ✓ Technology-Focused (4)                                      ║
║  ✓ Bundle Collections (4)                                      ║
║  ✓ Equipment & Devices (3)                                     ║
║  ✓ Add-ons (2)                                                 ║
║  ✓ Seasonal (3)                                                ║
║                                                                 ║
║  Use Cases:                                                     ║
║  • Homepage featured collections                                ║
║  • Targeted marketing campaigns                                 ║
║  • Customer segment personalization                             ║
║  • Seasonal promotions                                          ║
║  • Cross-selling and upselling                                  ║
║                                                                 ║
║  View in Admin: http://localhost:9000/app/collections          ║
║                                                                 ║
╚════════════════════════════════════════════════════════════════╝
  `);
}
