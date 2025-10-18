# Telco Bundle Products Guide

This guide explains how bundle products work in the telco catalog and how to create phone + plan packages.

## What are Bundle Products?

Bundle products combine multiple items (e.g., a phone + a mobile plan) into a single purchasable product with its own pricing. In telco, this is commonly used for:

- **Phone + Plan packages** - Device with service plan
- **Triple Play bundles** - Internet + TV + Phone
- **Device + Accessory bundles** - Phone + case + charger

## How Bundles Work in Medusa

Bundles use Medusa's **Inventory Kit** feature:

1. **Individual Products Exist**: Phone and plan are separate products
2. **Bundle References Inventory**: Bundle variant has an `inventory_items` array
3. **Automatic Inventory Management**: When bundle is purchased, phone inventory is deducted
4. **Independent Pricing**: Bundle has its own discounted price

### Example: Premium Phone + Unlimited Plan Bundle

```
Bundle Product
├─ Variant: "Complete Bundle" ($129.99/month)
   ├─ inventory_items:
   │  └─ Phone inventory item (required_quantity: 1)
   └─ prices: $129.99 (discounted from $139.99 if bought separately)
```

When a customer buys this bundle:
- ✅ 1 phone deducted from inventory
- ✅ Mobile plan activated (no inventory needed)
- ✅ Customer pays bundle price

## Current Bundles

### 1. Premium 5G Phone + Unlimited Plan Bundle

**Price:** $129.99/month (save $200)

**Includes:**
- Premium 5G Smartphone (Black, 24-month installment)
- 5G Premium Unlimited Plan
- Unlimited 5G data, calls, and texts
- International roaming included
- 5G hotspot included
- Priority network access

**Target:** Power users who want the best

**SKU:** `BUNDLE-PREMIUM-PHONE-UNLIMITED`

---

### 2. Premium 5G Phone + Plus Plan Bundle

**Price:** $99.99/month (save $150)

**Includes:**
- Premium 5G Smartphone (Black, full price)
- 5G Plus Plan
- 50GB 5G data per month
- Unlimited calls and texts
- 5G hotspot: 15GB

**Target:** Everyday users who want great value

**SKU:** `BUNDLE-PREMIUM-PHONE-PLUS`

## Creating Bundles

### Using the Seed Script

```bash
npm run seed:telco-bundles
```

This creates 2 pre-configured phone + plan bundles.

**Prerequisites:**
1. Products must exist (`npm run seed:telco`)
2. Inventory must be set up (`npm run seed:inventory`)
3. Phone products must have inventory items

### Manual Creation via Admin UI

1. **Create individual products first**:
   - Phone (with inventory management enabled)
   - Mobile plan (virtual, no inventory)

2. **Create bundle product**:
   - Go to Products → Create
   - Enter bundle details (title, description, pricing)
   - In the Variants step:
     - Enable "Has inventory kit" toggle
     - This opens a new "Inventory Kits" step

3. **Configure Inventory Kit**:
   - Click "Add Item"
   - Select phone's inventory item from dropdown
   - Set required quantity (usually 1)
   - Save

### Programmatic Creation

```typescript
import { createProductsWorkflow } from "@medusajs/medusa/core-flows";

// Get phone's inventory item ID
const phoneProduct = await productModuleService.retrieveProduct(phoneId);
const phoneVariant = phoneProduct.variants[0];
const inventoryItems = await inventoryModule.listInventoryItems({
  sku: phoneVariant.sku,
});

// Create bundle
await createProductsWorkflow(container).run({
  input: {
    products: [{
      title: "Phone + Plan Bundle",
      handle: "bundle-phone-plan",
      categories: [{ id: bundleCategoryId }],
      variants: [{
        title: "Complete Bundle",
        sku: "BUNDLE-001",
        manage_inventory: true,
        prices: [
          {
            amount: 9999, // $99.99
            currency_code: "usd",
          },
        ],
        // Inventory kit references phone
        inventory_items: [{
          inventory_item_id: inventoryItems[0].id,
          required_quantity: 1,
        }],
      }],
      options: [{
        title: "Bundle Option",
        values: ["Complete Bundle"],
      }],
    }],
  },
});
```

## Bundle Metadata Structure

Bundles include rich metadata for displaying bundle details:

```json
{
  "bundle_type": "phone_plan",
  "bundle_items": [
    {
      "product_id": "prod_xxx",
      "product_title": "Premium 5G Smartphone",
      "variant_id": "variant_xxx",
      "variant_title": "Black - 24-Month Installment"
    },
    {
      "product_id": "prod_yyy",
      "product_title": "5G Premium Unlimited",
      "variant_id": "variant_yyy",
      "variant_title": "Monthly"
    }
  ],
  "savings_amount": 20000,
  "contract_length": "24 months",
  "features": [
    "Premium 5G Smartphone (Black, 24-month payment)",
    "Unlimited 5G data, calls, and texts",
    "International roaming included",
    "Save $200 versus buying separately"
  ]
}
```

## Important Notes

### ✅ What Works

- **Inventory tracking**: Bundle correctly tracks and deducts phone inventory
- **Custom pricing**: Bundle can have discounted or custom pricing
- **Multiple items**: Can include multiple inventory items in one bundle
- **Stock availability**: Bundle shows as "out of stock" if phone inventory is depleted

### ⚠️ Limitations

Medusa's basic inventory kit feature has some limitations:

1. **Fulfillment**: All items in bundle fulfill together (can't ship phone now, activate plan later)
2. **Separate pricing**: Can't show individual item prices within bundle in UI
3. **Partial availability**: If you want more advanced features (separate fulfillment, partial returns, etc.), you need to build a custom Bundled Product Module

See the [Bundled Products Tutorial](https://docs.medusajs.com/resources/recipes/bundled-products) for advanced implementations.

## Use Cases

### Telco Bundles

1. **Device + Plan**
   - Phone + Mobile Plan
   - Tablet + Data Plan
   - Hotspot Device + Unlimited Data

2. **Service Bundles**
   - Internet + TV (Double Play)
   - Internet + TV + Phone (Triple Play)
   - All Services + Equipment (Complete Home)

3. **Promotional Bundles**
   - New Customer: Phone + Plan + Accessories
   - Student Package: Basic Phone + Student Plan
   - Family Bundle: Multiple Plans + Multiple Devices

### Pricing Strategies

1. **Installment + Service**: Phone paid over 24 months + monthly plan
2. **Upfront + Service**: Full phone price + discounted plan
3. **Contract Lock-in**: Free phone with 24-month plan commitment
4. **Buy-one-get-one**: Two plans, second device free

## Testing Bundles

1. **Check inventory**:
   ```bash
   psql -d medusa-v2 -c "SELECT p.title, pv.sku, il.stocked_quantity FROM product p JOIN product_variant pv ON p.id = pv.product_id JOIN inventory_item ii ON pv.sku = ii.sku JOIN inventory_level il ON ii.id = il.inventory_item_id WHERE p.title LIKE '%Bundle%';"
   ```

2. **Add bundle to cart**: Use storefront or API
3. **Complete purchase**: Verify phone inventory decreases by 1
4. **Check out-of-stock**: Reduce phone inventory to 0, bundle should show unavailable

## API Examples

### Get Bundle with Inventory Info

```bash
curl -H "x-publishable-api-key: YOUR_KEY" \
  "http://localhost:9000/store/products?handle=bundle-premium-phone-unlimited-plan"
```

### Add Bundle to Cart

```bash
curl -X POST -H "Content-Type: application/json" \
  -H "x-publishable-api-key: YOUR_KEY" \
  -d '{
    "variant_id": "variant_xxx",
    "quantity": 1
  }' \
  "http://localhost:9000/store/carts/{cart_id}/line-items"
```

## Troubleshooting

### Bundle shows "Out of Stock" but phone has inventory

**Cause**: Stock location not linked to sales channel

**Fix**:
```bash
npm run seed:inventory
```

This ensures stock location is linked to the sales channel.

### Bundle inventory not decreasing when purchased

**Cause**: `manage_inventory` not enabled on bundle variant

**Solution**: Bundle variant must have `manage_inventory: true` and reference phone's inventory item.

### Can't find phone's inventory item ID

**Query**:
```bash
psql -d medusa-v2 -c "SELECT ii.id, ii.sku, ii.title FROM inventory_item ii WHERE ii.sku LIKE '%PHONE%';"
```

## Next Steps

1. **Add images to bundles**: Run `npm run add-product-images` after creating bundles
2. **Create collections**: Add bundles to promotional collections
3. **Custom storefront UI**: Build special bundle display pages
4. **Advanced bundles**: Consider custom Bundled Product Module for complex requirements

## Resources

- [Medusa Inventory Kits](https://docs.medusajs.com/resources/commerce-modules/inventory/inventory-kit)
- [Creating Bundle Products](https://docs.medusajs.com/user-guide/products/create/bundle)
- [Advanced Bundled Products Recipe](https://docs.medusajs.com/resources/recipes/bundled-products)
