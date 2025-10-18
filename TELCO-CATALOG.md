# Telco Product Catalog

This document describes the comprehensive telco product catalog that has been created for your Medusa store.

## Quick Start

### Run the Telco Seed Script

First, make sure your Medusa server is NOT running, then execute:

```bash
npm run seed:telco
```

This will populate your database with a complete telco product catalog.

---

## Product Catalog Overview

### 📱 Mobile Plans (8 products, 13 variants)

#### Postpaid Plans
1. **5G Premium Unlimited** - $89.99/month
   - Unlimited 5G data, calls, texts
   - International roaming in 200+ countries
   - 50GB mobile hotspot
   - HD streaming
   - Variants: Monthly, Annual

2. **5G Plus** - $59.99/month
   - 100GB of 5G data
   - Unlimited calls and texts
   - 15GB mobile hotspot
   - SD streaming
   - Variants: Monthly, Annual

3. **4G Essential** - $39.99/month
   - 30GB of 4G LTE data
   - Unlimited calls and texts
   - 5GB mobile hotspot
   - Variant: Monthly

#### Prepaid Plans
4. **Prepaid Flex** - Starting at $25
   - No contract, flexible data
   - Unlimited talk and text
   - Variants: 5GB, 10GB, 20GB, Unlimited
   - Options: 30 Days or 90 Days validity

---

### 🌐 Internet Services (3 products, 4 variants)

1. **Fiber Gigabit Internet** - $69.99-$89.99/month
   - 1 Gbps symmetrical speeds
   - Unlimited data
   - Router included
   - Professional installation
   - Variants: No Contract, 12 Months, 24 Months

2. **Cable Internet 500Mbps** - $59.99/month
   - 500 Mbps download, 50 Mbps upload
   - 1500GB data cap
   - Modem included

3. **Cable Internet 100Mbps** - $39.99/month
   - 100 Mbps download, 10 Mbps upload
   - 500GB data cap
   - Perfect for basic usage

---

### 📺 TV Packages (3 products)

1. **Premium TV Package** - $129.99/month
   - 300+ channels
   - Premium channels: HBO, Showtime, Starz, Cinemax
   - Sports packages: NFL, NBA, MLB, NHL
   - 500 hours DVR storage
   - 4K streaming, 5 simultaneous streams

2. **Entertainment TV Package** - $79.99/month
   - 150+ channels
   - 100 hours DVR storage
   - HD streaming, 3 simultaneous streams

3. **Basic TV Package** - $49.99/month
   - 60+ essential channels
   - Local channels and news
   - 20 hours DVR storage
   - 2 simultaneous streams

---

### 📦 Service Bundles (3 products, 4 variants)

1. **Ultimate Bundle** - $179.99-$199.99/month
   - 5G Premium Mobile + Fiber 1 Gbps + Premium TV
   - **Save $50/month!**
   - Variants: 12 Months, 24 Months

2. **Double Play Bundle** - $139.99/month
   - Fiber 1 Gbps Internet + Entertainment TV
   - **Save $30/month!**

3. **Mobile + Internet Bundle** - $104.99/month
   - 5G Plus Mobile + Fiber 500 Mbps Internet
   - **Save $25/month!**

---

### ➕ Add-ons & Extras (6 products, 11 variants)

1. **International Roaming Pack** - $15-$40
   - Use your plan in 200+ countries
   - Variants: 7 Days, 14 Days, 30 Days

2. **Extra Data Pack** - $10-$60
   - Additional high-speed data
   - Variants: 5GB, 10GB, 20GB, 50GB

3. **Device Protection Plan** - $14.99/month
   - Coverage for damage, loss, theft
   - Same-day replacement
   - Up to 2 claims per year

4. **Premium Sports Package** - $29.99/month
   - All major sports leagues
   - Live games, replays, highlights

5. **Static IP Address** - $15/month
   - Dedicated IP for internet connection
   - Perfect for remote access and hosting

---

### 📱 Devices & Equipment (4 products, 7 variants)

1. **Premium 5G Smartphone** - $999
   - 256GB storage, 6.7" OLED display
   - Triple camera system
   - Colors: Black, Silver, Blue
   - Options: Full Price, 24-Month ($41.63/mo), 36-Month installments
   - **Physical product - requires shipping**

2. **Wi-Fi 6 Mesh Router System** - $199-$479
   - Covers up to 6,000 sq ft
   - Supports 75+ devices
   - Variants: 1-Pack, 2-Pack, 3-Pack
   - **Physical product - requires shipping**

3. **4K Streaming Set-Top Box** - $149
   - 4K streaming, voice remote
   - 1TB DVR storage
   - Record up to 6 shows simultaneously
   - **Physical product - requires shipping**

4. **Mobile Hotspot Device** - $129
   - Portable 5G hotspot
   - Connect up to 10 devices
   - 24-hour battery life
   - **Physical product - requires shipping**

---

## Product Features

### Service Products (No Shipping Required)
- **Mobile Plans**: All mobile plans are service products (no shipping)
- **Internet Services**: All internet services are service products
- **TV Packages**: All TV packages are service products
- **Bundles**: All bundles are service products
- **Add-ons**: All add-ons are service products

These products have:
- `shipping_profile_id`: Not set (no shipping required)
- `manage_inventory`: Set to `false`

### Physical Products (Require Shipping)
- **Devices & Equipment**: Phones, routers, set-top boxes, hotspots

These products have:
- `shipping_profile_id`: Set to default shipping profile
- `manage_inventory`: Set to `true`
- `weight`: Specified in grams

---

## Product Metadata

All service products include rich metadata for advanced features:

### Mobile Plans Metadata:
```json
{
  "service_type": "mobile_plan",
  "plan_type": "postpaid|prepaid",
  "network_type": "5G|4G_LTE",
  "data_limit": "unlimited|100GB|30GB",
  "data_speed": "premium|standard",
  "hotspot_data": "50GB|15GB|5GB",
  "streaming_quality": "HD|SD",
  "international_roaming": true|false,
  "features": [...],
  "activation_fee": 35.00,
  "sim_card_required": true,
  "contract_options": [...]
}
```

### Internet Services Metadata:
```json
{
  "service_type": "internet",
  "technology": "fiber|cable|dsl",
  "download_speed": "1000Mbps|500Mbps|100Mbps",
  "upload_speed": "1000Mbps|50Mbps|10Mbps",
  "data_cap": "unlimited|1500GB|500GB",
  "installation_required": true,
  "installation_fee": 99.00,
  "equipment_included": true,
  "equipment_type": "fiber_router|cable_modem"
}
```

### TV Packages Metadata:
```json
{
  "service_type": "tv",
  "channel_count": 300|150|60,
  "dvr_hours": 500|100|20,
  "simultaneous_streams": 5|3|2,
  "resolution": "4K|HD",
  "premium_channels": [...],
  "sports_packages": [...]
}
```

### Bundles Metadata:
```json
{
  "service_type": "bundle",
  "bundle_type": "triple_play|double_play|mobile_internet",
  "included_services": [...],
  "monthly_savings": 50.00
}
```

---

## Product Categories

Six main categories are created:

1. **Mobile Plans** (handle: `mobile-plans`)
2. **Internet Services** (handle: `internet-services`)
3. **TV Packages** (handle: `tv-packages`)
4. **Service Bundles** (handle: `service-bundles`)
5. **Add-ons & Extras** (handle: `add-ons-extras`)
6. **Devices & Equipment** (handle: `devices-equipment`)

---

## Product Options & Variants

### Common Option Types:

- **Billing Cycle**: Monthly, Annual
- **Contract Length**: No Contract, 12 Months, 24 Months
- **Data Amount**: 5GB, 10GB, 20GB, Unlimited
- **Duration**: 7 Days, 14 Days, 30 Days
- **Speed**: 100Mbps, 500Mbps, 1Gbps
- **Color**: Black, Silver, Blue
- **Pack Size**: 1-Pack, 2-Pack, 3-Pack
- **Purchase Option**: Full Price, Installments

---

## Pricing

All products support **multi-currency pricing**:
- USD (US Dollars)
- EUR (Euros)

Prices are in cents (e.g., `5999` = $59.99)

---

## Usage in Storefront

### Filtering Service Products

To show only service products (no shipping required):

```javascript
// Products without shipping profile = services
const services = products.filter(p => !p.shipping_profile_id)
```

### Filtering Physical Products

To show only physical products (with shipping):

```javascript
// Products with shipping profile = physical goods
const devices = products.filter(p => p.shipping_profile_id)
```

### Accessing Product Metadata

```javascript
// Check if product is a mobile plan
if (product.metadata?.service_type === 'mobile_plan') {
  const networkType = product.metadata.network_type // "5G"
  const dataLimit = product.metadata.data_limit // "unlimited"
  const features = product.metadata.features // [...]
}
```

### Bundle Recommendations

Use bundle metadata to show savings:

```javascript
if (product.metadata?.service_type === 'bundle') {
  const savings = product.metadata.monthly_savings // 50.00
  console.log(`Save $${savings}/month!`)
}
```

---

## Customization

### Adding More Products

Edit `src/scripts/seed-telco.ts` and add more products to the `products` array.

### Modifying Existing Products

1. Edit the product data in `seed-telco.ts`
2. Re-run the seed script:
   ```bash
   npm run seed:telco
   ```

### Creating Your Own Service Types

Add custom metadata fields to products:

```typescript
metadata: {
  service_type: "your_custom_service",
  custom_field_1: "value",
  custom_field_2: 123,
  features: ["feature1", "feature2"]
}
```

---

## Next Steps

1. **View Products**: Log into Admin Dashboard at `http://localhost:9000/app`
2. **Browse Catalog**: Go to Products section
3. **Filter by Category**: Use the category filters
4. **Edit Products**: Click on any product to customize
5. **Export Products**: Use the Export button to backup your catalog
6. **Create Orders**: Test purchasing services and devices

---

## API Examples

### List Mobile Plans

```bash
GET /store/products?category_id={mobile-plans-category-id}
```

### List Bundles

```bash
GET /store/products?category_id={service-bundles-category-id}
```

### Search by Service Type

Use metadata filtering in your storefront to filter by service type.

---

## Summary

**Total Products**: 30+
**Total Variants**: 60+
**Categories**: 6
**Service Products**: 26
**Physical Products**: 4

This comprehensive telco catalog provides everything you need to run a full-service telecommunications business with Medusa!
