# Telco Database Seeding Guide

This guide explains how to populate your Medusa database with telco products, collections, and images using the seeding scripts from the latest commit.

## Prerequisites

Before seeding the database, ensure:

1. **PostgreSQL is running**
   ```bash
   brew services list | grep postgresql
   # Should show "started"
   ```
   If not running:
   ```bash
   brew services start postgresql@14
   ```

2. **Database exists**
   ```bash
   psql -d medusa-v2 -c "SELECT version();"
   ```
   If database doesn't exist:
   ```bash
   createdb medusa-v2
   ```

3. **Migrations are up to date**
   ```bash
   npx medusa db:migrate
   ```

4. **Environment is configured**
   - `.env` file exists with `DATABASE_URL` set
   - Backend server can be running or stopped (scripts work either way)

5. **Storefront is configured for external images** (Required for product images)

   The storefront Next.js configuration must allow images from `placehold.co`:

   **File:** `/Users/mos/sources/medusa-ai/medusa-store/next.config.js`

   ```javascript
   images: {
     remotePatterns: [
       {
         protocol: "https",
         hostname: "placehold.co",
       },
       // ... other patterns
     ],
   }
   ```

   This configuration is already present in the medusa-store repository. If you're using a different storefront or custom setup, ensure you add this pattern to allow the placeholder images to load.

   **Why this is needed:** Next.js requires explicit configuration for external image domains for security. Without this, product images from placehold.co will fail to load in the storefront even though they're correctly stored in the database.

## Seeding Process

### Step 1: Seed Telco Products

This creates 30+ products including mobile plans, internet services, TV packages, bundles, devices, and add-ons.

```bash
npm run seed:telco
```

**What this creates:**
- **Mobile Plans**: 5G Premium Unlimited, 5G Plus, 4G Essential, Prepaid Flex
- **Internet Services**: Fiber Gigabit, Cable 500Mbps, Cable 100Mbps
- **TV Packages**: Premium TV, Entertainment TV, Basic TV
- **Bundles**: Ultimate Bundle, Double Play, Mobile + Internet
- **Devices**: Premium 5G Smartphone, Mobile Hotspot, Mesh Router, Set-Top Box
- **Add-ons**: Device Protection, International Roaming, Sports Package, Static IP, Extra Data

**Expected output:**
```
✓ Created category: Mobile Plans
✓ Created category: Internet Services
✓ Created category: TV & Streaming
✓ Created category: Bundles
✓ Created category: Devices & Equipment
✓ Created category: Add-ons & Extras
✓ Created 30+ products with 60+ variants
```

**Time:** ~30-60 seconds

### Step 2: Seed Collections

This creates 26 marketing and organizational collections.

```bash
npm run seed:telco-collections
```

**What this creates:**
- **Marketing & Promotional** (5): New Customer Specials, Limited Time Offers, Best Value Plans, Most Popular, Featured This Month
- **Customer Segments** (5): Family Plans, Business Solutions, Student & Senior Discounts, Remote Worker Essentials, Gaming & Streaming
- **Technology** (4): 5G Ready, Fiber Internet, Unlimited Everything, 4K & HD Streaming
- **Bundles** (4): Triple Play Deals, Double Savings, Complete Home Solutions, Mobile + Internet Combos
- **Equipment** (3): Latest 5G Devices, Smart Home Equipment, Bundle with Device
- **Add-ons** (2): International Travelers, Premium Add-ons
- **Seasonal** (3): Back to School, Holiday Specials, Summer Travel Essentials

**Expected output:**
```
✓ Created 26 collections
✓ Assigned products to collections
```

**Time:** ~20-30 seconds

### Step 3: Add Product Images

This assigns color-themed placeholder images to all products.

```bash
npm run add-product-images
```

**What this creates:**
- Color-coded images by service type:
  - **Mobile Plans**: Blue/Purple theme (#4F46E5, #6366F1, #818CF8)
  - **Internet Services**: Green/Teal theme (#059669, #10B981, #14B8A6)
  - **TV Packages**: Red/Orange theme (#DC2626, #EF4444, #F97316)
  - **Bundles**: Purple/Pink theme (#7C3AED, #8B5CF6, #A855F7)
  - **Devices**: Dark/Slate theme (#1E293B, #334155, #475569)
  - **Add-ons**: Yellow/Amber theme (#D97706, #F59E0B)

**Expected output:**
```
✓ Added images to: 5G Premium Unlimited
✓ Added images to: Fiber Gigabit Internet
✓ Added images to: Premium TV Package
... (22 products total)
✓ Products Updated: 22
```

**Time:** ~20-30 seconds

### Step 4: Seed Inventory

This creates inventory items and stock levels for physical device products (smartphones, routers, hotspots, set-top boxes).

```bash
npm run seed:inventory
```

**What this creates:**
- **Stock Location**: Default warehouse location (or uses existing one)
- **Inventory Management**: Enabled for device products, disabled for service products
- **Stock Levels** by device type:
  - Premium Smartphones: 50 units
  - Mobile Hotspots: 100 units
  - Mesh Routers: 75 units
  - Set-Top Boxes: 150 units

**Expected output:**
```
✓ Using existing stock location: Main Warehouse
✓ Found 4 device products that need inventory
✓ Created inventory for variant: Black - 128GB (SKU: PHONE-5G-BLK-128)
✓ Created inventory for variant: Silver - 256GB (SKU: PHONE-5G-SLV-256)
... (device variants)
✓ Configured: 5G Premium Unlimited (no inventory needed)
... (service products)
✓ Inventory Items Created: 8
```

**Time:** ~30-45 seconds

**Note:** Service products (mobile plans, internet services, TV packages, bundles, add-ons) don't need inventory management as they are digital/virtual products. Only physical devices get inventory tracking.

## Complete Seeding (All Steps)

To run all seeding steps at once:

```bash
npm run seed:telco && npm run seed:telco-collections && npm run add-product-images && npm run seed:inventory
```

**Total time:** ~2-3 minutes

## Verification

### 1. Verify in Database

Check product count:
```bash
psql -d medusa-v2 -c "SELECT COUNT(*) as total_products FROM product;"
```
Expected: At least 22 products

Check collections count:
```bash
psql -d medusa-v2 -c "SELECT COUNT(*) as total_collections FROM product_collection;"
```
Expected: At least 26 collections

Check images count:
```bash
psql -d medusa-v2 -c "SELECT COUNT(*) as total_images FROM image WHERE product_id IS NOT NULL;"
```
Expected: At least 60 images

Check inventory count:
```bash
psql -d medusa-v2 -c "SELECT COUNT(*) as total_inventory FROM inventory_item;"
```
Expected: At least 8 inventory items (for device variants)

Check stock levels:
```bash
psql -d medusa-v2 -c "SELECT il.stocked_quantity, ii.sku, ii.title FROM inventory_level il JOIN inventory_item ii ON il.inventory_item_id = ii.id LIMIT 5;"
```
Expected: Devices with stock quantities (50-150 units)

### 2. Verify in Admin Dashboard

1. Start the backend (if not running):
   ```bash
   npm run dev
   ```

2. Open Admin Dashboard: http://localhost:9000/app

3. Navigate to **Products** → You should see all 22+ telco products

4. Navigate to **Collections** → You should see all 26 collections

5. Click any product → Check that images are visible in the Media section

6. Navigate to **Inventory** → You should see inventory items for device products

7. Click a device product → Check the "Inventory" tab to see stock levels by location

### 3. Verify in Storefront

1. Start the storefront:
   ```bash
   cd /Users/mos/sources/medusa-ai/medusa-store
   npm run dev
   ```

2. Open storefront: http://localhost:8000

3. Browse products → Images should be visible with color-coded themes

4. Check collections → Products should be organized in collections

## Re-seeding

### Re-run All Seeds
If you want to re-seed from scratch:

1. **Clear existing data** (optional):
   ```bash
   psql -d medusa-v2 -c "TRUNCATE product, product_collection, product_category CASCADE;"
   ```

2. **Re-run seeds**:
   ```bash
   npm run seed:telco && npm run seed:telco-collections && npm run add-product-images
   ```

### Update Only Images
If you only want to update product images:

```bash
npm run add-product-images
```

This will overwrite existing images with new ones.

### Update Only Collections
If you only want to update collections:

```bash
npm run seed:telco-collections
```

This will create new collections and update product assignments.

## Troubleshooting

### Error: "Database connection refused"

**Solution:**
```bash
brew services start postgresql@14
```

### Error: "Category not found" or "Collection not found"

**Solution:** Run seeds in order:
1. First: `npm run seed:telco` (creates categories)
2. Then: `npm run seed:telco-collections`
3. Finally: `npm run add-product-images`

### Error: "Product options are not provided"

**Solution:** This error shouldn't occur with the latest scripts, but if it does:
```bash
git pull origin telco_products
npm run seed:telco
```

### Images not showing in storefront

**Cause:** Next.js requires explicit configuration to allow external images from `placehold.co`.

**Solution:**

1. Verify images are in database:
   ```bash
   psql -d medusa-v2 -c "SELECT title, thumbnail FROM product LIMIT 3;"
   ```

2. **Verify Next.js config allows placehold.co** (see Prerequisites #5 above):
   ```bash
   grep -A 5 "placehold.co" /Users/mos/sources/medusa-ai/medusa-store/next.config.js
   ```

   Expected output should show:
   ```javascript
   {
     protocol: "https",
     hostname: "placehold.co",
   }
   ```

   If missing, add it to the `images.remotePatterns` array in `next.config.js`.

3. Restart storefront after config changes:
   ```bash
   cd /Users/mos/sources/medusa-ai/medusa-store
   # Stop with Ctrl+C, then:
   npm run dev
   ```

4. Clear browser cache or hard refresh (Cmd+Shift+R on Mac)

### Duplicate products on re-seeding

**Solution:** The seed scripts will create duplicate products if run multiple times. To avoid this, clear the database first:

```bash
psql -d medusa-v2 -c "TRUNCATE product CASCADE;"
npm run seed:telco
```

## What Gets Created

### Database Tables Populated

- `product` - 22+ products
- `product_variant` - 60+ variants
- `product_category` - 6 categories
- `product_collection` - 26 collections
- `image` - 60+ images
- `price` - 120+ prices (USD and EUR)
- `inventory_item` - 8+ items (for device products)
- `inventory_level` - 8+ stock levels
- `stock_location` - 1 default warehouse

### Categories Hierarchy

```
├── Mobile Plans (5 products)
├── Internet Services (3 products)
├── TV & Streaming (3 products)
├── Bundles (3 products)
├── Devices & Equipment (4 products)
└── Add-ons & Extras (4 products)
```

### Collections by Type

```
Marketing & Promotional (5)
├── New Customer Specials
├── Limited Time Offers
├── Best Value Plans
├── Most Popular
└── Featured This Month

Customer Segments (5)
├── Family Plans
├── Business Solutions
├── Student & Senior Discounts
├── Remote Worker Essentials
└── Gaming & Streaming

Technology (4)
├── 5G Ready
├── Fiber Internet
├── Unlimited Everything
└── 4K & HD Streaming

Bundles (4)
├── Triple Play Deals
├── Double Savings
├── Complete Home Solutions
└── Mobile + Internet Combos

Equipment (3)
├── Latest 5G Devices
├── Smart Home Equipment
└── Bundle with Device

Add-ons (2)
├── International Travelers
└── Premium Add-ons

Seasonal (3)
├── Back to School
├── Holiday Specials
└── Summer Travel Essentials
```

## Next Steps

After seeding:

1. **Replace placeholder images** with real product images via Admin UI
2. **Customize product descriptions** and metadata
3. **Adjust pricing** based on your market
4. **Configure shipping profiles** for physical devices
5. **Set up payment providers** (Stripe, etc.)
6. **Test checkout flow** with test orders

## Additional Resources

- **Product Catalog Documentation**: `TELCO-CATALOG.md`
- **Setup Guide**: `SETUP.md`
- **Medusa Documentation**: https://docs.medusajs.com
- **Seed Scripts Location**: `src/scripts/`

## Support

If you encounter issues:

1. Check the error message carefully
2. Review the troubleshooting section above
3. Check Medusa logs: Backend terminal output
4. Verify database connection: `psql -d medusa-v2 -c "\dt"`
5. Review the seed scripts: `src/scripts/seed-telco*.ts`
