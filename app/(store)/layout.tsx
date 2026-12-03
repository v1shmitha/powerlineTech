import Link from "next/link";
import { Truck, ShieldCheck, Headphones, CreditCard } from "lucide-react";
import { StoreProvider } from "@/engine/hooks/StoreProvider";
import { storeConfig } from "@/engine/lib/config";
import StorefrontNav from "@/engine/components/layout/StorefrontNav";
import { getShopMenu } from "@/engine/api/shop-menu";
import { shopHref } from "@/lib/shop-menu";
import type { Metadata } from "next";

export const metadata: Metadata = {
  // Title strategy (default + template) is defined once in the root layout.
  description: "Shop laptops, desktops, monitors and accessories at great prices.",
};

const perks = [
  { icon: Truck, title: "Island-wide delivery", text: "Free on orders over LKR 50,000" },
  { icon: ShieldCheck, title: "Genuine warranty", text: "Official brand coverage" },
  { icon: CreditCard, title: "Card, COD or KOKO", text: "Pay the way that suits you" },
  { icon: Headphones, title: "Expert support", text: "Help choosing your perfect setup" },
];

// Most categories listed in the footer's Shop column before "View all".
const FOOTER_CATEGORY_LIMIT = 10;

const helpLinks = [
  { label: "Shipping Info", href: "/shipping-info" },
  { label: "Returns & Refunds", href: "/returns-policy" },
  { label: "Terms of Service", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy-policy" },
];

const accountLinks = [
  { label: "My Account", href: "/account" },
  { label: "Orders", href: "/account/orders" },
  { label: "Wishlist", href: "/account/wishlist" },
  { label: "Cart", href: "/cart" },
];

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const menu = await getShopMenu();

  const shopLinks = [
    { label: "All Products", href: "/products" },
    ...menu.conditions.map((c) => ({ label: c.label, href: shopHref(c.value) })),
    ...menu.categories
      .slice(0, FOOTER_CATEGORY_LIMIT)
      .map((c) => ({ label: c.name, href: shopHref(undefined, c.slug) })),
    ...(menu.categories.length > FOOTER_CATEGORY_LIMIT
      ? [{ label: "View all", href: "/categories" }]
      : []),
  ];

  return (
    <StoreProvider>
      <div className="min-h-screen flex flex-col bg-background">
        <StorefrontNav menu={menu} />
        <main className="flex-1">{children}</main>

        <footer className="relative mt-20 overflow-hidden border-t border-border bg-card/50">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
          {/* Perks strip */}
          <div className="border-b border-border">
            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-6 py-8 md:grid-cols-4">
              {perks.map(({ icon: Icon, title, text }) => (
                <div key={title} className="group flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-muted text-primary ring-1 ring-border transition-transform duration-300 group-hover:scale-110">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-foreground">{title}</p>
                    <p className="text-xs text-muted-foreground">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <Link href="/" className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-base font-black text-primary-foreground">
                  {storeConfig.name.charAt(0)}
                </span>
                <span className="text-lg font-bold tracking-tight text-foreground">{storeConfig.name}</span>
              </Link>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
                Your one-stop shop for cutting-edge laptops, desktops, components and accessories.
                Top brands, unbeatable prices, delivered across Sri Lanka.
              </p>
            </div>

            {[
              { heading: "Shop", links: shopLinks },
              { heading: "Help", links: helpLinks },
              { heading: "Account", links: accountLinks },
            ].map((col) => (
              <div key={col.heading}>
                <p className="mb-3 text-sm font-semibold text-foreground">
                  {col.heading}
                </p>
                <ul className="space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="text-sm text-muted-foreground transition-colors hover:text-primary"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="border-t border-border">
            <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-5 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between">
              <span>© {new Date().getFullYear()} {storeConfig.name}. All rights reserved.</span>
              <span>All prices in LKR.</span>
            </div>
          </div>
        </footer>
      </div>
    </StoreProvider>
  );
}
