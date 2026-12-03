import { config } from "dotenv"
config()

import { PrismaClient, Prisma } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"

const connectionString = process.env.DATABASE_URL!
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

// Money is always passed as a decimal string, never a JS float.
const lkr = (amount: string) => new Prisma.Decimal(amount)

type VariantSeed = {
  sku: string
  stock: number
  price: string
  /** condition / storage / ram / colour (+ colourHex for the swatch). Attributes that
   * don't apply to a product type (e.g. RAM on a monitor) are omitted. */
  attributes: { condition?: string; storage?: string; ram?: string; colour: string; colourHex: string }
}

type ProductSeed = {
  name: string
  slug: string
  description: string
  categorySlug: string
  isFeatured?: boolean
  tags: string[]
  metadata: { brand: string; warranty: string; specs: string }
  image: { url: string; altText: string }
  variants: VariantSeed[]
}

const CATEGORIES = [
  { name: "Laptops", slug: "laptops", sortOrder: 1 },
  { name: "Desktops", slug: "desktops", sortOrder: 2 },
  { name: "Components", slug: "components", sortOrder: 3 },
  { name: "Monitors", slug: "monitors", sortOrder: 4 },
  { name: "Peripherals", slug: "peripherals", sortOrder: 5 },
  { name: "Storage", slug: "storage", sortOrder: 6 },
  { name: "Networking", slug: "networking", sortOrder: 7 },
  { name: "Accessories", slug: "accessories", sortOrder: 8 },
]

const SILVER = { colour: "Silver", colourHex: "#C0C0C0" }
const SPACE_GREY = { colour: "Space Grey", colourHex: "#4A4A4F" }
const BLACK = { colour: "Black", colourHex: "#1A1A1A" }
const WHITE = { colour: "White", colourHex: "#F5F5F5" }

// Condition values
const BRAND_NEW = "Brand New"
const USED = "Used"

const PRODUCTS: ProductSeed[] = [
  // ─── LAPTOPS ────────────────────────────────────────
  {
    name: "Nimbus 14 Ultrabook",
    slug: "nimbus-14-ultrabook",
    description:
      "A 1.2 kg aluminium ultrabook with a 14\" 2.8K display and all-day battery life. Built for work on the move.",
    categorySlug: "laptops",
    isFeatured: true,
    tags: ["laptop", "ultrabook", "business"],
    metadata: {
      brand: "Nimbus",
      warranty: "2 years local warranty",
      specs: "14\" 2.8K OLED · 12-core processor · Wi-Fi 6E · 2× USB-C, 1× HDMI · 65W USB-C charging",
    },
    image: {
      url: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800",
      altText: "Nimbus 14 Ultrabook on a desk",
    },
    variants: [
      { sku: "NB14-N-16-512-SLV", stock: 8, price: "289900.00", attributes: { condition: BRAND_NEW, storage: "512GB", ram: "16GB", ...SILVER } },
      { sku: "NB14-N-16-1TB-SLV", stock: 5, price: "324900.00", attributes: { condition: BRAND_NEW, storage: "1TB", ram: "16GB", ...SILVER } },
      { sku: "NB14-N-32-1TB-SLV", stock: 3, price: "374900.00", attributes: { condition: BRAND_NEW, storage: "1TB", ram: "32GB", ...SILVER } },
      { sku: "NB14-N-16-512-GRY", stock: 6, price: "289900.00", attributes: { condition: BRAND_NEW, storage: "512GB", ram: "16GB", ...SPACE_GREY } },
      { sku: "NB14-U-16-512-SLV", stock: 4, price: "219900.00", attributes: { condition: USED, storage: "512GB", ram: "16GB", ...SILVER } },
      { sku: "NB14-U-16-1TB-SLV", stock: 2, price: "249900.00", attributes: { condition: USED, storage: "1TB", ram: "16GB", ...SILVER } },
    ],
  },
  {
    name: "Vortex 16 Gaming Laptop",
    slug: "vortex-16-gaming-laptop",
    description:
      "16\" 240Hz QHD gaming laptop with a dedicated 8GB graphics card and vapour-chamber cooling.",
    categorySlug: "laptops",
    isFeatured: true,
    tags: ["laptop", "gaming"],
    metadata: {
      brand: "Vortex",
      warranty: "1 year local warranty",
      specs: "16\" QHD 240Hz · 14-core processor · 8GB dedicated GPU · RGB keyboard · 2.5Gb Ethernet",
    },
    image: {
      url: "https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=800",
      altText: "Vortex 16 Gaming Laptop with backlit keyboard",
    },
    variants: [
      { sku: "VX16-N-16-1TB-BLK", stock: 4, price: "459900.00", attributes: { condition: BRAND_NEW, storage: "1TB", ram: "16GB", ...BLACK } },
      { sku: "VX16-N-32-1TB-BLK", stock: 3, price: "509900.00", attributes: { condition: BRAND_NEW, storage: "1TB", ram: "32GB", ...BLACK } },
      { sku: "VX16-N-32-2TB-BLK", stock: 2, price: "559900.00", attributes: { condition: BRAND_NEW, storage: "2TB", ram: "32GB", ...BLACK } },
      { sku: "VX16-U-16-1TB-BLK", stock: 3, price: "349900.00", attributes: { condition: USED, storage: "1TB", ram: "16GB", ...BLACK } },
    ],
  },
  // ─── DESKTOPS ───────────────────────────────────────
  {
    name: "Forge Tower Gaming PC",
    slug: "forge-tower-gaming-pc",
    description:
      "Pre-built gaming and creator tower with a tempered-glass case, liquid cooling, and room to upgrade.",
    categorySlug: "desktops",
    isFeatured: true,
    tags: ["desktop", "gaming", "workstation"],
    metadata: {
      brand: "Forge",
      warranty: "3 years parts, 1 year labour",
      specs: "16-core processor · 12GB dedicated GPU · 850W Gold PSU · 240mm AIO cooler · Wi-Fi 6",
    },
    image: {
      url: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=800",
      altText: "Forge Tower Gaming PC with blue fan lighting",
    },
    variants: [
      { sku: "FRG-N-32-1TB-BLK", stock: 5, price: "529900.00", attributes: { condition: BRAND_NEW, storage: "1TB", ram: "32GB", ...BLACK } },
      { sku: "FRG-N-64-2TB-BLK", stock: 2, price: "649900.00", attributes: { condition: BRAND_NEW, storage: "2TB", ram: "64GB", ...BLACK } },
      { sku: "FRG-N-32-1TB-WHT", stock: 3, price: "539900.00", attributes: { condition: BRAND_NEW, storage: "1TB", ram: "32GB", ...WHITE } },
      { sku: "FRG-U-32-1TB-BLK", stock: 4, price: "399900.00", attributes: { condition: USED, storage: "1TB", ram: "32GB", ...BLACK } },
    ],
  },
  // ─── COMPONENTS ─────────────────────────────────────
  {
    name: "RX 7700 XT Graphics Card",
    slug: "rx-7700-xt-graphics-card",
    description:
      "12GB GDDR6 graphics card with hardware ray tracing. Ideal for 1440p gaming and AI-accelerated workloads.",
    categorySlug: "components",
    isFeatured: true,
    tags: ["gpu", "graphics", "gaming"],
    metadata: {
      brand: "AMD",
      warranty: "2 years",
      specs: "12GB GDDR6 · PCIe 4.0 x16 · 2× HDMI 2.1 · 2× DisplayPort 2.1 · 182W TDP",
    },
    image: {
      url: "https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800",
      altText: "Graphics card with RGB lighting",
    },
    variants: [
      { sku: "GPU-7700XT-N-BLK", stock: 6, price: "119900.00", attributes: { condition: BRAND_NEW, ...BLACK } },
      { sku: "GPU-7700XT-U-BLK", stock: 4, price: "84900.00", attributes: { condition: USED, ...BLACK } },
    ],
  },
  {
    name: "DDR5 32GB RAM Kit",
    slug: "ddr5-32gb-ram-kit",
    description:
      "Dual-channel DDR5 kit (2×16GB) running at 5600MHz. Compatible with the latest Intel and AMD platforms.",
    categorySlug: "components",
    tags: ["ram", "memory", "ddr5"],
    metadata: {
      brand: "Corsair",
      warranty: "Lifetime warranty",
      specs: "2×16GB · DDR5-5600 · CL36 · 1.1V · XMP 3.0 / EXPO ready · Black heatspreader",
    },
    image: {
      url: "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=800",
      altText: "DDR5 RAM sticks with black heatspreader",
    },
    variants: [
      { sku: "RAM-32-5600-N-BLK", stock: 15, price: "29900.00", attributes: { condition: BRAND_NEW, ram: "32GB", ...BLACK } },
      { sku: "RAM-64-5600-N-BLK", stock: 8, price: "54900.00", attributes: { condition: BRAND_NEW, ram: "64GB", ...BLACK } },
      { sku: "RAM-32-5600-U-BLK", stock: 6, price: "19900.00", attributes: { condition: USED, ram: "32GB", ...BLACK } },
    ],
  },
  // ─── MONITORS ───────────────────────────────────────
  {
    name: "Clarity 27\" 4K Monitor",
    slug: "clarity-27-4k-monitor",
    description:
      "27\" 4K IPS display with 99% sRGB coverage and a single-cable USB-C connection with 90W charging.",
    categorySlug: "monitors",
    tags: ["monitor", "4k", "usb-c"],
    metadata: {
      brand: "Clarity",
      warranty: "3 years with zero dead-pixel guarantee",
      specs: "27\" 3840×2160 IPS · 60Hz · 99% sRGB · USB-C 90W · HDMI 2.0 · DisplayPort 1.4 · Height-adjustable stand",
    },
    image: {
      url: "https://images.unsplash.com/photo-1585792180666-f7347c490ee2?w=800",
      altText: "Clarity 27 inch 4K monitor on a white desk",
    },
    variants: [
      { sku: "CLR27-N-SLV", stock: 10, price: "149900.00", attributes: { condition: BRAND_NEW, ...SILVER } },
      { sku: "CLR27-N-BLK", stock: 7, price: "144900.00", attributes: { condition: BRAND_NEW, ...BLACK } },
      { sku: "CLR27-U-BLK", stock: 5, price: "109900.00", attributes: { condition: USED, ...BLACK } },
    ],
  },
  // ─── PERIPHERALS ────────────────────────────────────
  {
    name: "HomeVault 2-Bay NAS",
    slug: "homevault-2-bay-nas",
    description:
      "Network storage for home and small office: automatic backups, file sharing, and media streaming. Ships with drives installed.",
    categorySlug: "peripherals",
    tags: ["nas", "backup"],
    metadata: {
      brand: "HomeVault",
      warranty: "2 years (drives included)",
      specs: "2-bay, RAID 0/1 · Quad-core processor · 2× 1GbE · USB 3.2 backup port",
    },
    image: {
      url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800",
      altText: "Network storage hardware",
    },
    variants: [
      { sku: "HV2-N-4TB-BLK", stock: 6, price: "119900.00", attributes: { condition: BRAND_NEW, storage: "4TB", ...BLACK } },
      { sku: "HV2-N-8TB-BLK", stock: 4, price: "164900.00", attributes: { condition: BRAND_NEW, storage: "8TB", ...BLACK } },
      { sku: "HV2-U-4TB-BLK", stock: 3, price: "89900.00", attributes: { condition: USED, storage: "4TB", ...BLACK } },
    ],
  },
  // ─── STORAGE ────────────────────────────────────────
  {
    name: "Samsung 990 Pro NVMe SSD",
    slug: "samsung-990-pro-nvme-ssd",
    description:
      "PCIe 4.0 NVMe SSD with sequential reads up to 7,450 MB/s. M.2 2280 form factor, fits most laptops and desktops.",
    categorySlug: "storage",
    isFeatured: true,
    tags: ["ssd", "nvme", "storage"],
    metadata: {
      brand: "Samsung",
      warranty: "5 years",
      specs: "M.2 2280 · PCIe 4.0 NVMe · 7,450/6,900 MB/s read/write · TLC NAND · includes heatsink",
    },
    image: {
      url: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=800",
      altText: "Samsung NVMe SSD M.2",
    },
    variants: [
      { sku: "SSD-990P-N-1TB-BLK", stock: 20, price: "29900.00", attributes: { condition: BRAND_NEW, storage: "1TB", ...BLACK } },
      { sku: "SSD-990P-N-2TB-BLK", stock: 12, price: "49900.00", attributes: { condition: BRAND_NEW, storage: "2TB", ...BLACK } },
      { sku: "SSD-990P-U-1TB-BLK", stock: 6, price: "19900.00", attributes: { condition: USED, storage: "1TB", ...BLACK } },
    ],
  },
  // ─── NETWORKING ─────────────────────────────────────
  {
    name: "AX3000 Wi-Fi 6 Router",
    slug: "ax3000-wifi-6-router",
    description:
      "Dual-band Wi-Fi 6 router with 4 Gigabit LAN ports. Covers up to 2,000 sq ft and handles 60+ simultaneous devices.",
    categorySlug: "networking",
    tags: ["router", "wifi6", "networking"],
    metadata: {
      brand: "TP-Link",
      warranty: "3 years",
      specs: "AX3000 · 2.4GHz + 5GHz · OFDMA & MU-MIMO · 4× Gigabit LAN · USB 3.0 NAS port",
    },
    image: {
      url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800",
      altText: "Wi-Fi 6 router with antennas",
    },
    variants: [
      { sku: "RTR-AX3K-N-BLK", stock: 15, price: "24900.00", attributes: { condition: BRAND_NEW, ...BLACK } },
      { sku: "RTR-AX3K-U-BLK", stock: 7, price: "16900.00", attributes: { condition: USED, ...BLACK } },
    ],
  },
  // ─── ACCESSORIES ────────────────────────────────────
  {
    name: "Slim Wireless Keyboard",
    slug: "slim-wireless-keyboard",
    description:
      "Full-size low-profile keyboard with quiet scissor switches. Pairs with up to three devices over Bluetooth or the USB receiver.",
    categorySlug: "accessories",
    tags: ["keyboard", "wireless"],
    metadata: {
      brand: "Nimbus",
      warranty: "1 year",
      specs: "Bluetooth 5.1 + 2.4GHz receiver · Multi-device (3) · USB-C rechargeable · Windows/macOS layouts",
    },
    image: {
      url: "https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=800",
      altText: "White slim wireless keyboard",
    },
    variants: [
      { sku: "KB-SLIM-N-WHT", stock: 25, price: "12900.00", attributes: { condition: BRAND_NEW, ...WHITE } },
      { sku: "KB-SLIM-N-BLK", stock: 18, price: "12900.00", attributes: { condition: BRAND_NEW, ...BLACK } },
    ],
  },
]

async function main() {
  console.log("Seeding database...")

  // Upserts throughout so the seed can be re-run safely against a database
  // that already has data (slugs/SKUs are the stable keys).

  // ─── CATEGORIES ─────────────────────────────────────
  const categoryIds = new Map<string, string>()
  for (const c of CATEGORIES) {
    const category = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, sortOrder: c.sortOrder, isActive: true },
      create: c,
    })
    categoryIds.set(c.slug, category.id)
  }

  // ─── COLLECTIONS ────────────────────────────────────
  const newArrivals = await prisma.collection.upsert({
    where: { slug: "new-arrivals" },
    update: {},
    create: { name: "New Arrivals", slug: "new-arrivals", sortOrder: 1 },
  })
  const deals = await prisma.collection.upsert({
    where: { slug: "deals" },
    update: {},
    create: { name: "Deals", slug: "deals", sortOrder: 2 },
  })

  // ─── PRODUCTS + VARIANTS + IMAGES ──────────────────
  const productIds = new Map<string, string>()
  for (const p of PRODUCTS) {
    const categoryId = categoryIds.get(p.categorySlug)!
    // Listing price is the cheapest variant, so "from" prices are honest.
    const basePrice = p.variants
      .map((v) => lkr(v.price))
      .reduce((min, price) => (price.lt(min) ? price : min))

    const productData = {
      name: p.name,
      description: p.description,
      categoryId,
      basePrice,
      isFeatured: p.isFeatured ?? false,
      isActive: true,
      tags: p.tags,
      metadata: p.metadata,
    }

    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: productData,
      create: { slug: p.slug, ...productData },
    })
    productIds.set(p.slug, product.id)

    for (const v of p.variants) {
      const variantData = {
        productId: product.id,
        stock: v.stock,
        price: lkr(v.price),
        attributes: v.attributes,
        isActive: true,
      }
      await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: variantData,
        create: { sku: v.sku, ...variantData },
      })
    }

    await prisma.image.deleteMany({ where: { productId: product.id } })
    await prisma.image.create({
      data: { productId: product.id, url: p.image.url, altText: p.image.altText, isPrimary: true },
    })
  }

  // ─── ASSIGN PRODUCTS TO COLLECTIONS ─────────────────
  const assignments = [
    { slug: "nimbus-14-ultrabook", collectionId: newArrivals.id, sortOrder: 1 },
    { slug: "vortex-16-gaming-laptop", collectionId: newArrivals.id, sortOrder: 2 },
    { slug: "forge-tower-gaming-pc", collectionId: newArrivals.id, sortOrder: 3 },
    { slug: "clarity-27-4k-monitor", collectionId: deals.id, sortOrder: 1 },
    { slug: "homevault-2-bay-nas", collectionId: deals.id, sortOrder: 2 },
    { slug: "slim-wireless-keyboard", collectionId: deals.id, sortOrder: 3 },
  ]
  for (const a of assignments) {
    const productId = productIds.get(a.slug)!
    await prisma.productCollection.upsert({
      where: { productId_collectionId: { productId, collectionId: a.collectionId } },
      update: { sortOrder: a.sortOrder },
      create: { productId, collectionId: a.collectionId, sortOrder: a.sortOrder },
    })
  }

  const variantCount = PRODUCTS.reduce((n, p) => n + p.variants.length, 0)
  console.log("Seed complete:")
  console.log(`  ${CATEGORIES.length} categories`)
  console.log(`  ${PRODUCTS.length} products, ${variantCount} variants, ${PRODUCTS.length} images`)
  console.log("  2 collections")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
