import { ExecArgs } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils";
import {
  createInventoryItemsWorkflow,
  updateProductVariantsWorkflow,
} from "@medusajs/medusa/core-flows";

export default async function seedInventory({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const productModuleService = container.resolve(Modules.PRODUCT);
  const stockLocationModule = container.resolve(Modules.STOCK_LOCATION);

  logger.info("Seeding inventory for telco products...");

  // Get or create default stock location
  let stockLocations = await stockLocationModule.listStockLocations();
  let defaultLocation = stockLocations[0];

  if (!defaultLocation) {
    logger.info("No stock location found. Creating default location...");
    defaultLocation = await stockLocationModule.createStockLocations({
      name: "Main Warehouse",
      address: {
        address_1: "123 Main St",
        city: "New York",
        country_code: "US",
        postal_code: "10001",
      },
    });
    logger.info(`Created stock location: ${defaultLocation.name}`);
  } else {
    logger.info(`Using existing stock location: ${defaultLocation.name}`);
  }

  // Get all products
  const allProducts = await productModuleService.listProducts({
    relations: ["variants"],
  });

  // Filter products that need inventory (physical devices)
  const deviceProducts = allProducts.filter(
    (p: any) =>
      p.handle?.startsWith("device-") || p.metadata?.product_type === "device"
  );

  logger.info(
    `Found ${deviceProducts.length} device products that need inventory`
  );

  let inventoryCount = 0;
  let variantCount = 0;

  for (const product of deviceProducts) {
    logger.info(`Processing: ${product.title}`);

    // Update variants to enable inventory management
    for (const variant of product.variants) {
      if (!variant.manage_inventory) {
        await updateProductVariantsWorkflow(container).run({
          input: {
            selector: { id: variant.id },
            update: {
              manage_inventory: true,
            },
          },
        });
        variantCount++;
      }

      // Create inventory item for this variant
      const inventoryItem = await createInventoryItemsWorkflow(container).run({
        input: {
          items: [
            {
              sku: variant.sku || `INV-${variant.id}`,
              title: `${product.title} - ${variant.title}`,
              description: `Inventory for ${product.title} - ${variant.title}`,
              requires_shipping: true,
              location_levels: [
                {
                  location_id: defaultLocation.id,
                  stocked_quantity: determineStockQuantity(product.handle),
                },
              ],
            },
          ],
        },
      });

      inventoryCount++;
      logger.info(
        `  ✓ Created inventory for variant: ${variant.title} (SKU: ${variant.sku})`
      );
    }
  }

  // Now handle service products (no inventory, but ensure manage_inventory is false)
  const serviceProducts = allProducts.filter(
    (p: any) =>
      !p.handle?.startsWith("device-") && p.metadata?.service_type !== "device"
  );

  logger.info(`\nProcessing ${serviceProducts.length} service products...`);

  for (const product of serviceProducts) {
    for (const variant of product.variants) {
      if (variant.manage_inventory !== false) {
        await updateProductVariantsWorkflow(container).run({
          input: {
            selector: { id: variant.id },
            update: {
              manage_inventory: false,
            },
          },
        });
      }
    }
    logger.info(`  ✓ Configured: ${product.title} (no inventory needed)`);
  }

  logger.info(`
╔════════════════════════════════════════════════════════════════╗
║              INVENTORY SEEDED!                                  ║
╠════════════════════════════════════════════════════════════════╣
║                                                                 ║
║  Stock Location: ${defaultLocation.name.padEnd(46)}║
║                                                                 ║
║  Device Products: ${deviceProducts.length.toString().padEnd(45)}║
║  Variants with Inventory: ${variantCount.toString().padEnd(37)}║
║  Inventory Items Created: ${inventoryCount.toString().padEnd(37)}║
║                                                                 ║
║  Service Products: ${serviceProducts.length.toString().padEnd(44)}║
║  (No inventory management)                                      ║
║                                                                 ║
║  Stock Quantities by Product Type:                              ║
║  • Premium Smartphones: 50 units                               ║
║  • Mobile Hotspots: 100 units                                  ║
║  • Mesh Routers: 75 units                                      ║
║  • Set-Top Boxes: 150 units                                    ║
║                                                                 ║
║  View in Admin:                                                 ║
║  • Products: http://localhost:9000/app/products                ║
║  • Inventory: http://localhost:9000/app/inventory              ║
║                                                                 ║
╚════════════════════════════════════════════════════════════════╝
  `);
}

/**
 * Determine stock quantity based on product type
 */
function determineStockQuantity(handle?: string): number {
  if (!handle) return 50;

  if (handle.includes("phone") || handle.includes("smartphone")) {
    return 50; // Premium devices, lower stock
  }

  if (handle.includes("hotspot")) {
    return 100; // Popular device, higher stock
  }

  if (handle.includes("router") || handle.includes("mesh")) {
    return 75; // Moderate stock
  }

  if (handle.includes("set-top") || handle.includes("box")) {
    return 150; // High demand, higher stock
  }

  return 50; // Default stock level
}
