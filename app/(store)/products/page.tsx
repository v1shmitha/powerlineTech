import { getWishlistIds } from "@/engine/api/wishlist";
import { WishlistButton } from "@/engine/components/product/WishlistButton";
import { prisma } from "@/engine/lib/prisma";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { absoluteUrl, SITE_NAME } from "@/engine/lib/seo";
import { storeConfig } from "@/engine/lib/config";
import { shopHref } from "@/lib/shop-menu";
import { getShopConditions } from "@/engine/api/shop-menu";
import {
  attributeLabel,
  getVariantAttributes,
  isColourAttribute,
  sortAttributeValues,
} from "@/lib/variants";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}): Promise<Metadata> {
  const { category: categorySlug } = await searchParams;

  const category = categorySlug
    ? await prisma.category.findUnique({ where: { slug: categorySlug } })
    : null;

  if (category) {
    const description =
      category.description ??
      `Shop ${category.name} at ${SITE_NAME}.`;
    return {
      title: category.name,
      description,
      alternates: {
        canonical: absoluteUrl(`/products?category=${category.slug}`),
      },
      openGraph: {
        title: `${category.name} | ${SITE_NAME}`,
        description,
        url: absoluteUrl(`/products?category=${category.slug}`),
      },
    };
  }

  return {
    title: "All Products",
    description: `Browse every product available at ${SITE_NAME}.`,
    alternates: { canonical: absoluteUrl("/products") },
  };
}

type SearchParams = Record<string, string | string[] | undefined>;

function firstParam(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v || undefined;
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const category = firstParam(params.category);
  const sort = firstParam(params.sort);

  // Only attributes declared in the active store config are filterable —
  // arbitrary query keys are ignored rather than passed into the JSON query.
  const variantAttributes = storeConfig.variantAttributes;
  const activeFilters = variantAttributes
    .map((key) => ({ key, value: firstParam(params[key]) }))
    .filter((f): f is { key: string; value: string } => !!f.value);

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(category && { category: { slug: category } }),
      // All selected attributes must match the *same* variant, e.g. a
      // laptop that actually ships in 16GB RAM + 512GB, not one that has a
      // 16GB variant and a separate 512GB variant.
      ...(activeFilters.length > 0 && {
        variants: {
          some: {
            isActive: true,
            AND: activeFilters.map((f) => ({
              attributes: { path: [f.key], equals: f.value },
            })),
          },
        },
      }),
    },
    include: {
      images: { where: { isPrimary: true }, take: 1 },
      category: true,
      variants: { where: { isActive: true } },
    },
    orderBy:
      sort === "price-asc"
        ? { basePrice: "asc" }
        : sort === "price-desc"
          ? { basePrice: "desc" }
          : { createdAt: "desc" },
  });

  const [categories, wishlistIds, catalogVariants] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    getWishlistIds(),
    prisma.productVariant.findMany({
      where: { isActive: true, product: { isActive: true } },
      select: { attributes: true },
    }),
  ]);

  // Filter options come from the variants that actually exist in the
  // catalogue, so new RAM/storage/colour values appear without code changes.
  const attributeFilters = variantAttributes
    .map((key) => {
      const values = new Set<string>();
      for (const v of catalogVariants) {
        const value = getVariantAttributes(v.attributes)[key];
        if (value) values.add(value);
      }
      return {
        key,
        label: attributeLabel(key),
        values: sortAttributeValues([...values]),
        selected: firstParam(params[key]),
      };
    })
    .filter((f) => f.values.length > 0);

  const hasActiveFilters = !!(category || sort || activeFilters.length > 0);

  function formatPrice(amount: number) {
    return new Intl.NumberFormat(storeConfig.locale, {
      style: "currency",
      currency: storeConfig.currency,
      minimumFractionDigits: 0,
    }).format(amount);
  }

  const gridCols =
    storeConfig.layout.listingGrid === "4-col"
      ? "md:grid-cols-3 xl:grid-cols-4"
      : "md:grid-cols-3";

  const condition = firstParam(params.condition);
  const categoryName = categories.find((c) => c.slug === category)?.name;

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      {/* Breadcrumb + heading */}
      <nav className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href={shopHref(condition)} className="hover:text-foreground">
          {condition ?? "All Products"}
        </Link>
        {categoryName && (
          <>
            <span>/</span>
            <span className="text-foreground">{categoryName}</span>
          </>
        )}
      </nav>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          {condition && <span className="text-primary">{condition} </span>}
          {categoryName ?? (condition ? "Products" : "All Products")}
        </h1>
        <p className="text-sm text-muted-foreground">{products.length} items</p>
      </div>

      {/* Condition switch */}
      <div className="mb-10 inline-flex rounded-lg border border-border bg-card p-1">
        {[{ label: "All", value: undefined as string | undefined }, ...getShopConditions().map((c) => ({ label: c.label, value: c.value as string | undefined }))].map((opt) => {
          const active = condition === opt.value
          return (
            <Link
              key={opt.label}
              href={shopHref(opt.value, category)}
              className={`rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt.label}
            </Link>
          )
        })}
      </div>

      <div className="flex flex-col md:flex-row gap-10">
        {/* Filters */}
        <aside className="w-full md:w-48 shrink-0">
          <form method="GET">
            <div className="space-y-8">
              <div>
                <p className="text-xs text-muted-foreground mb-3">
                  Sort
                </p>
                <div className="space-y-2">
                  {[
                    { label: "Newest", value: "" },
                    { label: "Price: Low to High", value: "price-asc" },
                    { label: "Price: High to Low", value: "price-desc" },
                  ].map((option) => (
                    <label
                      key={option.value}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="sort"
                        value={option.value}
                        defaultChecked={
                          sort === option.value ||
                          (!sort && option.value === "")
                        }
                        className="accent-primary"
                      />
                      <span className="text-xs text-foreground">
                        {option.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs text-muted-foreground mb-3">
                  Category
                </p>
                <div className="space-y-2">
                  {categories.map((cat) => (
                    <label
                      key={cat.id}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="category"
                        value={cat.slug}
                        defaultChecked={category === cat.slug}
                        className="accent-primary"
                      />
                      <span className="text-xs text-foreground">{cat.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              {attributeFilters.map((filter) => (
                <div key={filter.key}>
                  <p className="text-xs text-muted-foreground mb-3">
                    {filter.label}
                  </p>
                  {isColourAttribute(filter.key) ? (
                    <div className="space-y-2">
                      {filter.values.map((value) => (
                        <label
                          key={value}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <input
                            type="radio"
                            name={filter.key}
                            value={value}
                            defaultChecked={filter.selected === value}
                            className="accent-primary"
                          />
                          <span className="text-xs text-foreground">{value}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {filter.values.map((value) => (
                        <label key={value} className="cursor-pointer">
                          <input
                            type="radio"
                            name={filter.key}
                            value={value}
                            defaultChecked={filter.selected === value}
                            className="peer sr-only"
                          />
                          <span className="inline-flex items-center justify-center min-w-9 h-9 px-2 rounded-md text-xs border transition-colors border-border text-foreground hover:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-checked:border-primary rounded-lg">
                            {value}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              <div className="space-y-2">
                <button
                  type="submit"
                  className="w-full bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/85 transition-colors rounded-lg"
                >
                  Apply
                </button>
                {hasActiveFilters && (
                  <a
                    href="/products"
                    className="block w-full text-center border border-border py-2.5 text-sm font-semibold text-muted-foreground hover:text-foreground hover:border-primary transition-colors rounded-lg"
                  >
                    Clear
                  </a>
                )}
              </div>
            </div>
          </form>
        </aside>

        {/* Product Grid */}
        <div className="flex-1">
          {products.length === 0 ? (
            <div className="py-20 text-center">
              <p className="text-muted-foreground text-sm">No products found.</p>
              <a
                href="/products"
                className="mt-4 inline-block text-sm text-foreground border-b border-primary"
              >
                Clear filters
              </a>
            </div>
          ) : (
            <div className={`grid grid-cols-2 ${gridCols} gap-4 md:gap-6`}>
              {products.map((product) => {
                const image = product.images[0];
                const totalStock = product.variants.reduce(
                  (sum, v) => sum + v.stock,
                  0,
                );
                return (
                  <Link
                    key={product.id}
                    href={`/products/${product.slug}`}
                    className="card-hover group flex flex-col overflow-hidden rounded-xl border border-border bg-card"
                  >
                    <div className="relative aspect-square bg-muted overflow-hidden">
                      {image ? (
                        <Image
                          src={image.url}
                          alt={product.name}
                          fill
                          sizes="(max-width: 768px) 50vw, (max-width: 1280px) 30vw, 340px"
                          className="object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <div className="absolute inset-0 bg-muted" />
                      )}
                      {totalStock === 0 && (
                        <div className="absolute top-3 left-3 rounded-sm bg-background px-2 py-1 text-xs text-muted-foreground">
                          Sold Out
                        </div>
                      )}
                      <div className="absolute top-3 right-3 z-10">
                        <WishlistButton
                          productId={product.id}
                          initialWishlisted={wishlistIds.includes(product.id)}
                        />
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col gap-1 p-3">
                      <p className="text-xs text-muted-foreground">
                        {product.category.name}
                      </p>
                      <p className="line-clamp-2 text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                        {product.name}
                      </p>
                      <p className="mt-auto pt-2 font-mono text-base font-semibold text-foreground">
                        {formatPrice(product.basePrice.toNumber())}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
