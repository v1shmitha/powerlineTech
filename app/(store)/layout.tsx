import Link from "next/link";
import Image from "next/image";
import { Truck, ShieldCheck, Headphones, CreditCard, Banknote, CalendarClock, Lock, ArrowUp, ChevronDown } from "lucide-react";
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

// Most categories listed in the footer's Categories column before "View all".
const FOOTER_CATEGORY_LIMIT = 8;

const helpLinks = [
  { label: "Shipping Info", href: "/shipping-info" },
  { label: "Returns & Refunds", href: "/returns-policy" },
  { label: "Track an Order", href: "/account/orders" },
  { label: "Terms of Service", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy-policy" },
];

const accountLinks = [
  { label: "My Account", href: "/account" },
  { label: "Orders", href: "/account/orders" },
  { label: "Wishlist", href: "/account/wishlist" },
  { label: "Cart", href: "/cart" },
];

// Shown as plain text chips (no card-brand logos), driven by the store config.
const PAYMENT_LABELS: Record<string, { label: string; icon: typeof CreditCard }> = {
  CARD: { label: "Credit / Debit card", icon: CreditCard },
  CASH_ON_DELIVERY: { label: "Cash on delivery", icon: Banknote },
  KOKO: { label: "KOKO instalments", icon: CalendarClock },
};

function FooterColumn({ heading, links }: { heading: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-foreground">{heading}</p>
      <ul className="space-y-2.5">
        {links.map((l) => (
          <li key={l.label + l.href}>
            <Link href={l.href} className="text-sm text-muted-foreground transition-colors hover:text-primary">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Phone-only collapsible link group. Tablet/desktop use FooterColumn instead. */
function FooterAccordion({
  heading,
  links,
  twoCol = false,
}: {
  heading: string
  links: { label: string; href: string }[]
  twoCol?: boolean
}) {
  return (
    <details className="group border-b border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
        {heading}
        <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <ul className={`grid gap-x-4 gap-y-3 pb-5 ${twoCol ? "grid-cols-2" : "grid-cols-1"}`}>
        {links.map((l) => (
          <li key={l.label + l.href}>
            <Link href={l.href} className="text-sm text-muted-foreground transition-colors hover:text-primary">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  )
}

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const menu = await getShopMenu();

  const shopLinks = [
    { label: "All Products", href: "/products" },
    ...menu.conditions.map((c) => ({ label: c.label, href: shopHref(c.value) })),
    { label: "Hot Deals", href: "/collections/deals" },
    { label: "Collections", href: "/collections" },
  ];

  const categoryLinks = [
    ...menu.categories
      .slice(0, FOOTER_CATEGORY_LIMIT)
      .map((c) => ({ label: c.name, href: shopHref(undefined, c.slug) })),
    ...(menu.categories.length > FOOTER_CATEGORY_LIMIT
      ? [{ label: "View all categories", href: "/categories" }]
      : []),
  ];

  return (
    <StoreProvider>
      <div className="min-h-screen flex flex-col bg-background">
        <StorefrontNav menu={menu} />
        <main className="flex-1">{children}</main>

        <footer id="site-footer" className="mt-20 border-t border-border bg-card/50">
          {/* Perks strip */}
          <div className="border-b border-border">
            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 py-6 sm:gap-6 sm:px-6 sm:py-8 md:grid-cols-4">
              {perks.map(({ icon: Icon, title, text }) => (
                <div
                  key={title}
                  className="group flex flex-col items-center gap-2 rounded-lg border border-border bg-background/40 p-3 text-center sm:flex-row sm:items-center sm:gap-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:text-left"
                >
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

          {/* Main: brand panel + link columns */}
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:gap-12 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-8">
            {/* Brand panel */}
            <div className="flex flex-col items-center text-center lg:col-span-4 lg:items-start lg:text-left">
              {/* Logo only, 5× the header size (160px tall). Shrinks on small screens. */}
              {/* Phones: large logo with side margins. Tablet/desktop unchanged. */}
              <Link
                href="/"
                aria-label={`${storeConfig.name} home`}
                className="block w-full px-10 sm:inline-block sm:w-auto sm:px-0"
              >
                <Image
                  src="/logo.svg"
                  alt={storeConfig.name}
                  width={273}
                  height={160}
                  unoptimized
                  className="h-auto w-full sm:max-w-[273px] lg:h-40 lg:w-auto"
                />
              </Link>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground sm:mt-6">
                Your one-stop shop for cutting-edge laptops, desktops, components and accessories.
                Top brands, unbeatable prices, delivered across Sri Lanka.
              </p>

              <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-foreground sm:mt-8">We accept</p>
              <ul className="mt-3 flex flex-wrap justify-center gap-2 lg:justify-start">
                {storeConfig.paymentMethods.map((m) => {
                  const p = PAYMENT_LABELS[m];
                  if (!p) return null;
                  const Icon = p.icon;
                  return (
                    <li
                      key={m}
                      className="flex items-center gap-1.5 rounded-md border border-border bg-background/60 px-2.5 py-1.5 text-xs text-muted-foreground"
                    >
                      <Icon className="h-3.5 w-3.5 text-primary" />
                      {p.label}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Phones: collapsible link groups */}
            <div className="border-t border-border sm:hidden">
              <FooterAccordion heading="Shop" links={shopLinks} />
              <FooterAccordion heading="Categories" links={categoryLinks} twoCol />
              <FooterAccordion heading="Help" links={helpLinks} />
              <FooterAccordion heading="Account" links={accountLinks} />
            </div>

            {/* Tablet & desktop: link columns */}
            <div className="hidden grid-cols-2 gap-x-6 gap-y-10 sm:grid sm:grid-cols-4 lg:col-span-8 lg:pl-8">
              <FooterColumn heading="Shop" links={shopLinks} />
              <FooterColumn heading="Categories" links={categoryLinks} />
              <FooterColumn heading="Help" links={helpLinks} />
              <FooterColumn heading="Account" links={accountLinks} />
            </div>
          </div>

          {/* Bottom bar */}
          <div className="border-t border-border">
            <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-6 text-xs text-muted-foreground sm:gap-3 sm:px-6 sm:py-5 md:flex-row md:justify-between">
              {/* Phones: full-width back-to-top button first */}
              <a
                href="#"
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-border py-2.5 text-sm font-medium text-foreground sm:hidden"
              >
                Back to top <ArrowUp className="h-4 w-4" />
              </a>
              <div className="order-last flex flex-col items-center gap-1 text-center sm:order-none sm:block">
                <span>© {new Date().getFullYear()} {storeConfig.name}. All rights reserved.</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                <span className="flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5" />
                  Secure card payments via PayHere
                </span>
                <span>All prices in LKR</span>
                <a href="#" className="hidden items-center gap-1 transition-colors hover:text-foreground sm:flex">
                  Back to top <ArrowUp className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </StoreProvider>
  );
}
