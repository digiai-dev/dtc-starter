import { ExecArgs } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils";
import {
  createInventoryItemsWorkflow,
  createInventoryLevelsWorkflow,
  updateProductVariantsWorkflow,
} from "@medusajs/medusa/core-flows";

export default async function seedInventory({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const productModuleService = container.resolve(Modules.PRODUCT);
  const stockLocationModule = container.resolve(Modules.STOCK_LOCATION);
  const inventoryModule = container.resolve(Modules.INVENTORY);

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

  // Link stock location to sales channels (required for storefront to see inventory)
  const remoteQuery = container.resolve("remoteQuery");
  const salesChannels = await remoteQuery.query({
    entryPoint: "sales_channel",
    fields: ["id", "name"],
  });

  if (salesChannels && salesChannels.length > 0) {
    for (const salesChannel of salesChannels) {
      try {
        await stockLocationModule.associateStockLocationsWithSalesChannels({
          stock_location_id: defaultLocation.id,
          sales_channel_id: salesChannel.id,
        });
        logger.info(
          `  ✓ Linked "${defaultLocation.name}" to sales channel "${salesChannel.name}"`
        );
      } catch (error: any) {
        // Link might already exist, which is fine
        if (!error.message?.includes("already")) {
          logger.warn(
            `  ! Could not link to sales channel "${salesChannel.name}": ${error.message}`
          );
        }
      }
    }
  }

  // Get all products with variants
  const allProducts = await productModuleService.listProducts();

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

    // Get variants for this product
    const variants = await productModuleService.listProductVariants({
      product_id: product.id,
    });

    // Update variants to enable inventory management
    for (const variant of variants) {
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

      // Check if inventory item already exists
      const sku = variant.sku || `INV-${variant.id}`;
      const existingInventoryItems = await inventoryModule.listInventoryItems({
        sku,
      });

      let inventoryItem;
      if (existingInventoryItems.length > 0) {
        inventoryItem = existingInventoryItems[0];
        logger.info(
          `  ✓ Found existing inventory item for: ${variant.title} (SKU: ${sku})`
        );
      } else {
        // Create new inventory item
        const result = await createInventoryItemsWorkflow(container).run({
          input: {
            items: [
              {
                sku,
                title: `${product.title} - ${variant.title}`,
                description: `Inventory for ${product.title} - ${variant.title}`,
                requires_shipping: true,
              },
            ],
          },
        });
        inventoryItem = result.result[0];
        inventoryCount++;
        logger.info(
          `  ✓ Created inventory item for: ${variant.title} (SKU: ${sku})`
        );
      }

      // Check if inventory level exists for this location
      const existingLevels = await inventoryModule.listInventoryLevels({
        inventory_item_id: inventoryItem.id,
        location_id: defaultLocation.id,
      });

      const stockQuantity = determineStockQuantity(product.handle);

      if (existingLevels.length > 0) {
        // Update existing level
        await inventoryModule.updateInventoryLevels({
          id: existingLevels[0].id,
          stocked_quantity: stockQuantity,
        });
        logger.info(
          `  ✓ Updated stock level to ${stockQuantity} units for: ${variant.title}`
        );
      } else {
        // Create new inventory level
        await createInventoryLevelsWorkflow(container).run({
          input: {
            inventory_levels: [
              {
                inventory_item_id: inventoryItem.id,
                location_id: defaultLocation.id,
                stocked_quantity: stockQuantity,
              },
            ],
          },
        });
        logger.info(
          `  ✓ Created stock level (${stockQuantity} units) for: ${variant.title}`
        );
      }
    }
  }

  // Now handle service products (no inventory, but ensure manage_inventory is false)
  const serviceProducts = allProducts.filter(
    (p: any) =>
      !p.handle?.startsWith("device-") && p.metadata?.service_type !== "device"
  );

  logger.info(`\nProcessing ${serviceProducts.length} service products...`);

  for (const product of serviceProducts) {
    const variants = await productModuleService.listProductVariants({
      product_id: product.id,
    });

    for (const variant of variants) {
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
