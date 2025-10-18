import { ExecArgs } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils";
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows";

export default async function addProductImages({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const productModuleService = container.resolve(Modules.PRODUCT);

  logger.info("Adding images to telco products...");

  // Get all products
  const allProducts = await productModuleService.listProducts();

  // Image mapping based on service type
  // Using solid colors without text - product titles display below images
  const imageUrls: Record<string, string[]> = {
    // Mobile Plans - Blue/Purple theme (gradient shades)
    mobile: [
      "https://placehold.co/600x800/4F46E5/4F46E5.png",
      "https://placehold.co/600x800/6366F1/6366F1.png",
      "https://placehold.co/600x800/818CF8/818CF8.png",
    ],
    // Internet Services - Green/Teal theme
    internet: [
      "https://placehold.co/600x800/059669/059669.png",
      "https://placehold.co/600x800/10B981/10B981.png",
      "https://placehold.co/600x800/14B8A6/14B8A6.png",
    ],
    // TV Services - Red/Orange theme
    tv: [
      "https://placehold.co/600x800/DC2626/DC2626.png",
      "https://placehold.co/600x800/EF4444/EF4444.png",
      "https://placehold.co/600x800/F97316/F97316.png",
    ],
    // Bundles - Purple/Pink theme
    bundle: [
      "https://placehold.co/600x800/7C3AED/7C3AED.png",
      "https://placehold.co/600x800/8B5CF6/8B5CF6.png",
      "https://placehold.co/600x800/A855F7/A855F7.png",
    ],
    // Devices - Dark/Slate theme
    device: [
      "https://placehold.co/600x800/1E293B/1E293B.png",
      "https://placehold.co/600x800/334155/334155.png",
      "https://placehold.co/600x800/475569/475569.png",
    ],
    // Add-ons - Yellow/Amber theme
    addon: [
      "https://placehold.co/600x800/D97706/D97706.png",
      "https://placehold.co/600x800/F59E0B/F59E0B.png",
    ],
  };

  let updatedCount = 0;

  for (const product of allProducts) {
    // Determine service type from metadata or handle
    let serviceType = "mobile"; // default

    if (product.metadata?.service_type) {
      const metaType = product.metadata.service_type as string;
      if (metaType.includes("mobile")) serviceType = "mobile";
      else if (metaType.includes("internet")) serviceType = "internet";
      else if (metaType.includes("tv")) serviceType = "tv";
      else if (metaType.includes("bundle")) serviceType = "bundle";
      else if (metaType.includes("addon")) serviceType = "addon";
    } else if (product.handle?.startsWith("device-")) {
      serviceType = "device";
    } else if (product.handle?.startsWith("bundle-")) {
      serviceType = "bundle";
    } else if (product.handle?.startsWith("addon-")) {
      serviceType = "addon";
    } else if (product.handle?.includes("fiber") || product.handle?.includes("cable") || product.handle?.includes("dsl")) {
      serviceType = "internet";
    } else if (product.handle?.includes("tv")) {
      serviceType = "tv";
    }

    // Get images for this service type
    const images = imageUrls[serviceType] || imageUrls.mobile;

    // Use the predefined images with icons (no customization needed)
    // Images already have appropriate icons and are sized for portrait display (600x800)
    const customImages = [...images];

    try {
      await updateProductsWorkflow(container).run({
        input: {
          selector: { id: product.id },
          update: {
            images: customImages.map((url, index) => ({
              url,
            })),
            thumbnail: customImages[0],
          },
        },
      });

      updatedCount++;
      logger.info(`Added images to: ${product.title}`);
    } catch (error) {
      logger.error(`Failed to update ${product.title}: ${error}`);
    }
  }

  logger.info(`
╔════════════════════════════════════════════════════════════════╗
║              PRODUCT IMAGES ADDED!                              ║
╠════════════════════════════════════════════════════════════════╣
║                                                                 ║
║  Products Updated: ${updatedCount.toString().padEnd(47)}║
║                                                                 ║
║  Image Style: Clean solid color backgrounds                     ║
║                                                                 ║
║  Color Themes by Service:                                       ║
║  • Mobile Plans: Blue/Purple shades                            ║
║  • Internet Services: Green/Teal shades                        ║
║  • TV Packages: Red/Orange shades                              ║
║  • Bundles: Purple/Pink shades                                 ║
║  • Devices: Dark/Slate shades                                  ║
║  • Add-ons: Yellow/Amber shades                                ║
║                                                                 ║
║  Note: Product titles display below images (no text overlay)   ║
║                                                                 ║
║  To add custom images:                                          ║
║  1. Upload images to your file storage                         ║
║  2. Update product images via Admin UI                         ║
║  3. Or modify this script with your image URLs                 ║
║                                                                 ║
║  View products: http://localhost:9000/app/products             ║
║                                                                 ║
╚════════════════════════════════════════════════════════════════╝
  `);
}
