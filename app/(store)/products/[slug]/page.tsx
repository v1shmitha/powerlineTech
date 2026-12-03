import { cache } from "react";
import type { Metadata } from "next";
import { prisma } from "@/engine/lib/prisma";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import AddToCartButton from "@/engine/components/product/AddToCartButton";
import { getWishlistIds } from "@/engine/api/wishlist";
import { WishlistButton } from "@/engine/components/product/WishlistButton";
import { absoluteUrl, serializeJsonLd, truncate, SITE_NAME } from "@/engine/lib/seo";
import { storeConfig } from "@/engine/lib/config";
import {
  attributeLabel,
  getVariantAttributes,
  sortAttributeValues,
} from "@/lib/variants";
import { EXTRA_FIELDS, extraFieldLabel } from "@/lib/product-fields";

// Memoised so generateMetadata and the page component share one query per request.
const getProduct = cache(async (slug: string) =>
  prisma.product.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      category: true,
      variants: { where: { isActive: true }, orderBy: { sku: "asc" } },
    },
  }),
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return { title: "Product not found" };
  }

  const description = product.description
    ? truncate(product.description)
    : `Shop ${product.name} in ${product.category.name} at ${SITE_NAME}.`;
  const image = product.images.find((i) => i.isPrimary) ?? product.images[0];
  const url = absoluteUrl(`/products/${product.slug}`);

  return {
    title: product.name,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title: product.name,
      description,
      url,
      images: image
        ? [{ url: image.url, alt: image.altText ?? product.name }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description,
      images: image ? [image.url] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [product, wishlistIds] = await Promise.all([
    getProduct(slug),
    getWishlistIds(),
  ]);

  if (!product) notFound();

  const metadata = product.metadata as Record<string, string>;

  // One picker per configured attribute that this product's variants use.
  const attributeOptions = storeConfig.variantAttributes
    .map((key) => ({
      key,
      label: attributeLabel(key),
      values: sortAttributeValues([
        ...new Set(
          product.variants
            .map((v) => getVariantAttributes(v.attributes)[key])
            .filter(Boolean),
        ),
      ]),
    }))
    .filter((o) => o.values.length > 0);

  const extraFields = EXTRA_FIELDS
    .map((key) => ({ key, label: extraFieldLabel(key), value: metadata[key] }))
    .filter((f) => typeof f.value === "string" && f.value.length > 0);

  const primaryImage =
    product.images.find((i) => i.isPrimary) ?? product.images[0];

  function formatPrice(amount: number) {
    return new Intl.NumberFormat(storeConfig.locale, {
      style: "currency",
      currency: storeConfig.currency,
      minimumFractionDigits: 0,
    }).format(amount);
  }

  const serializedVariants = product.variants.map((v) => ({
    ...v,
    price: Number(v.price),
    createdAt: v.createdAt.toISOString(),
    updatedAt: v.updatedAt.toISOString(),
  }));

  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const productUrl = absoluteUrl(`/products/${product.slug}`);

  // Customers pay the variant price (see AddToCartButton), so offers are built
  // from active variants; basePrice is only the fallback for variant-less products.
  const availability =
    totalStock > 0
      ? "https://schema.org/InStock"
      : "https://schema.org/OutOfStock";
  const variantPrices = serializedVariants.map((v) => v.price);
  const offers =
    variantPrices.length > 0
      ? {
          "@type": "AggregateOffer",
          url: productUrl,
          priceCurrency: storeConfig.currency,
          lowPrice: Math.min(...variantPrices),
          highPrice: Math.max(...variantPrices),
          offerCount: variantPrices.length,
          availability,
          itemCondition: "https://schema.org/NewCondition",
        }
      : {
          "@type": "Offer",
          url: productUrl,
          priceCurrency: storeConfig.currency,
          price: Number(product.basePrice),
          availability,
          itemCondition: "https://schema.org/NewCondition",
        };

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${productUrl}#product`,
        name: product.name,
        description: product.description ?? undefined,
        image: product.images.map((i) => i.url),
        sku: product.variants[0]?.sku ?? undefined,
        category: product.category.name,
        brand: { "@type": "Brand", name: metadata.brand || SITE_NAME },
        offers,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          {
            "@type": "ListItem",
            position: 2,
            name: product.category.name,
            item: absoluteUrl(`/products?category=${product.category.slug}`),
          },
          { "@type": "ListItem", position: 3, name: product.name, item: productUrl },
        ],
      },
    ],
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      {/* Breadcrumb + back */}
      <div className="flex items-center justify-between mb-8">
        <nav className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <span>/</span>
          <Link
            href={`/products?category=${product.category.slug}`}
            className="hover:text-foreground"
          >
            {product.category.name}
          </Link>
          <span>/</span>
          <span className="text-foreground">{product.name}</span>
        </nav>
        <Link
          href={`/products?category=${product.category.slug}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
          Back
        </Link>
      </div>

      <div className="grid md:grid-cols-2 gap-12 lg:gap-20">
        {/* Images */}
        <div className="space-y-3">
          <div className="relative aspect-square rounded-2xl border border-border bg-card overflow-hidden">
            {primaryImage ? (
              <Image
                src={primaryImage.url}
                alt={primaryImage.altText ?? product.name}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 600px"
                className="object-cover"
                priority
              />
            ) : (
              <div className="absolute inset-0 bg-muted" />
            )}
            {totalStock === 0 && (
              <div className="absolute top-3 left-3 rounded-sm bg-background px-2 py-1 text-xs text-muted-foreground">
                Sold Out
              </div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {product.images.map((img) => (
                <div
                  key={img.id}
                  className="relative aspect-square rounded-lg border border-border bg-muted overflow-hidden"
                >
                  <Image
                    src={img.url}
                    alt={img.altText ?? product.name}
                    fill
                    sizes="(max-width: 768px) 25vw, (max-width: 1280px) 12vw, 150px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="md:sticky md:top-24 self-start">
          <p className="text-xs text-muted-foreground mb-2">
            {product.category.name}
          </p>
          <div className="flex items-start justify-between gap-4">
            <h1
              className="text-3xl md:text-4xl text-foreground leading-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {product.name}
            </h1>
            <div className="relative mt-1">
              <WishlistButton
                productId={product.id}
                initialWishlisted={wishlistIds.includes(product.id)}
              />
            </div>
          </div>
          <p className="mt-3 text-lg text-foreground">
            {formatPrice(product.basePrice.toNumber())}
          </p>

          {product.description && (
            <p className="mt-5 text-sm text-muted-foreground leading-relaxed">
              {product.description}
            </p>
          )}

          <div className="mt-8">
            <AddToCartButton
              product={{
                id: product.id,
                name: product.name,
                slug: product.slug,
                basePrice: Number(product.basePrice),
                image: primaryImage?.url ?? null,
              }}
              variants={serializedVariants}
              attributeOptions={attributeOptions}
            />
          </div>

          {/* Extra fields from metadata, as declared by the store config */}
          {extraFields.length > 0 && (
            <div className="mt-8 border-t border-border pt-6 space-y-3">
              {extraFields.map((field) => (
                <div key={field.key}>
                  <p className="text-xs text-muted-foreground">
                    {field.label}
                  </p>
                  <p className="text-sm text-foreground mt-1 whitespace-pre-line">
                    {field.value}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
