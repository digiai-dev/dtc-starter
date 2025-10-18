import { ExecArgs } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils";
import { createProductsWorkflow } from "@medusajs/medusa/core-flows";

export default async function seedTelcoBundles({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const productModuleService = container.resolve(Modules.PRODUCT);
  const inventoryModule = container.resolve(Modules.INVENTORY);

  logger.info("Seeding telco bundle products...");

  // Get existing products
  const allProducts = await productModuleService.listProducts();

  // Find the phone product
  const phoneProduct = allProducts.find((p: any) =>
    p.handle?.includes("device-premium-5g-phone")
  );

  // Find mobile plan products
  const premiumPlan = allProducts.find((p: any) =>
    p.handle?.includes("5g-premium-unlimited")
  );
  const plusPlan = allProducts.find((p: any) => p.handle?.includes("5g-plus"));

  if (!phoneProduct) {
    logger.error("Premium 5G Smartphone not found. Please run seed:telco first.");
    return;
  }

  if (!premiumPlan && !plusPlan) {
    logger.error("5G Plans not found. Please run seed:telco first.");
    return;
  }

  logger.info("Found existing products for bundling...");

  // Get categories
  const bundleCategory = await productModuleService.listProductCategories({
    name: "Service Bundles",
  });

  if (!bundleCategory || bundleCategory.length === 0) {
    logger.error("Service Bundles category not found. Please run seed:telco first.");
    return;
  }

  const bundleCategoryId = bundleCategory[0].id;

  // Get variants with inventory items
  const getVariantsWithInventory = async (productId: string) => {
    const variants = await productModuleService.listProductVariants({
      product_id: productId,
    });

    for (const variant of variants) {
      // Get inventory items for this variant
      const inventoryItems = await inventoryModule.listInventoryItems({
        sku: variant.sku,
      });
      (variant as any).inventory_items = inventoryItems;
    }

    return variants;
  };

  // Create bundle products
  const bundles = [];

  // Bundle 1: Premium Phone + Premium Plan
  if (phoneProduct && premiumPlan) {
    const phoneVariants = await getVariantsWithInventory(phoneProduct.id);
    const planVariants = await getVariantsWithInventory(premiumPlan.id);

    const phoneVariant = phoneVariants[0]; // Black - 24M variant
    const planVariant = planVariants[0]; // Monthly variant

    if (phoneVariant && (phoneVariant as any).inventory_items?.length > 0) {
      logger.info(
        `Creating bundle: ${phoneProduct.title} + ${premiumPlan.title}`
      );

      bundles.push({
        title: "Premium 5G Phone + Unlimited Plan Bundle",
        subtitle: "Best Value - Premium smartphone with unlimited 5G data",
        handle: "bundle-premium-phone-unlimited-plan",
        description:
          "Get our flagship Premium 5G Smartphone paired with our best unlimited 5G plan. Enjoy ultra-fast 5G speeds, unlimited data, calls, and texts, plus international roaming included. Perfect for power users who demand the best.",
        status: "published" as const,
        categories: [{ id: bundleCategoryId }],
        metadata: {
          bundle_type: "phone_plan",
          bundle_items: [
            {
              product_id: phoneProduct.id,
              product_title: phoneProduct.title,
              variant_id: phoneVariant.id,
              variant_title: phoneVariant.title,
            },
            {
              product_id: premiumPlan.id,
              product_title: premiumPlan.title,
              variant_id: planVariant.id,
              variant_title: planVariant.title,
            },
          ],
          savings_amount: 20000, // $200 savings
          contract_length: "24 months",
          features: [
            "Premium 5G Smartphone (Black, 24-month payment)",
            "Unlimited 5G data, calls, and texts",
            "International roaming included",
            "5G hotspot included",
            "Priority network access",
            "Save $200 versus buying separately",
          ],
        },
        options: [
          {
            title: "Bundle Option",
            values: ["Complete Bundle"],
          },
        ],
        variants: [
          {
            title: "Complete Bundle",
            sku: "BUNDLE-PREMIUM-PHONE-UNLIMITED",
            manage_inventory: true,
            options: {
              "Bundle Option": "Complete Bundle",
            },
            prices: [
              {
                amount: 12999, // $129.99/month (normally $89.99 plan + $50 phone = $139.99)
                currency_code: "usd",
              },
              {
                amount: 11999,
                currency_code: "eur",
              },
            ],
            // Inventory kit - references the phone's inventory
            inventory_items: [
              {
                inventory_item_id: (phoneVariant as any).inventory_items[0].id,
                required_quantity: 1,
              },
            ],
          },
        ],
      });
    }
  }

  // Bundle 2: Premium Phone + Plus Plan
  if (phoneProduct && plusPlan) {
    const phoneVariants = await getVariantsWithInventory(phoneProduct.id);
    const planVariants = await getVariantsWithInventory(plusPlan.id);

    const phoneVariant = phoneVariants[2]; // Black Full Price variant
    const planVariant = planVariants[0]; // Monthly variant

    if (phoneVariant && (phoneVariant as any).inventory_items?.length > 0) {
      logger.info(`Creating bundle: ${phoneProduct.title} + ${plusPlan.title}`);

      bundles.push({
        title: "Premium 5G Phone + Plus Plan Bundle",
        subtitle: "Great Value - Premium phone with generous data allowance",
        handle: "bundle-premium-phone-plus-plan",
        description:
          "Premium 5G Smartphone with our 5G Plus plan featuring 50GB data, perfect for everyday users. Get the latest technology at an affordable monthly rate with significant savings.",
        status: "published" as const,
        categories: [{ id: bundleCategoryId }],
        metadata: {
          bundle_type: "phone_plan",
          bundle_items: [
            {
              product_id: phoneProduct.id,
              product_title: phoneProduct.title,
              variant_id: phoneVariant.id,
              variant_title: phoneVariant.title,
            },
            {
              product_id: plusPlan.id,
              product_title: plusPlan.title,
              variant_id: planVariant.id,
              variant_title: planVariant.title,
            },
          ],
          savings_amount: 15000, // $150 savings
          contract_length: "24 months",
          features: [
            "Premium 5G Smartphone (Black, full price)",
            "50GB 5G data per month",
            "Unlimited calls and texts",
            "5G hotspot: 15GB",
            "Save $150 versus buying separately",
          ],
        },
        options: [
          {
            title: "Bundle Option",
            values: ["Complete Bundle"],
          },
        ],
        variants: [
          {
            title: "Complete Bundle",
            sku: "BUNDLE-PREMIUM-PHONE-PLUS",
            manage_inventory: true,
            options: {
              "Bundle Option": "Complete Bundle",
            },
            prices: [
              {
                amount: 9999, // $99.99/month
                currency_code: "usd",
              },
              {
                amount: 9299,
                currency_code: "eur",
              },
            ],
            inventory_items: [
              {
                inventory_item_id: (phoneVariant as any).inventory_items[0].id,
                required_quantity: 1,
              },
            ],
          },
        ],
      });
    }
  }

  // Create all bundles
  if (bundles.length > 0) {
    const { result: createdBundles } = await createProductsWorkflow(
      container
    ).run({
      input: {
        products: bundles,
      },
    });

    logger.info(`✓ Created ${createdBundles.length} bundle products`);

    for (const bundle of createdBundles) {
      logger.info(`  - ${bundle.title}`);
    }
  } else {
    logger.warn("No bundles created. Check that all required products exist.");
  }

  logger.info(`
╔════════════════════════════════════════════════════════════════╗
║              TELCO BUNDLES SEEDED!                              ║
╠════════════════════════════════════════════════════════════════╣
║                                                                 ║
║  Bundle Products Created: ${bundles.length.toString().padEnd(39)}║
║                                                                 ║
║  Bundles:                                                       ║
║  1. Premium 5G Phone + Unlimited Plan                          ║
║     • $129.99/month (save $200)                                ║
║     • Unlimited 5G data, calls, texts                          ║
║     • International roaming included                           ║
║                                                                 ║
║  2. Premium 5G Phone + Plus Plan                               ║
║     • $99.99/month (save $150)                                 ║
║     • 50GB 5G data per month                                   ║
║     • Great for everyday users                                 ║
║                                                                 ║
║  How Bundles Work:                                              ║
║  • Bundle uses inventory kit referencing phone inventory       ║
║  • When bundle is purchased, phone inventory is deducted       ║
║  • Mobile plan is virtual (no inventory needed)                ║
║  • Bundle has its own discounted price                         ║
║                                                                 ║
║  View in Admin: http://localhost:9000/app/products             ║
║  Filter by: Bundles category                                    ║
║                                                                 ║
╚════════════════════════════════════════════════════════════════╝
  `);
}
