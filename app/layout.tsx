import type { Metadata, Viewport } from "next"
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google"
import "./globals.css"
import { Toaster } from "sonner"
import { StoreProvider } from "@/engine/hooks/StoreProvider"
import { storeConfig } from "@/engine/lib/config"
import { SITE_URL, SITE_NAME } from "@/engine/lib/seo"

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
})

// Used for headings and for numbers like prices and specs.
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono-display",
  display: "swap",
})

export const viewport: Viewport = {
  themeColor: "#121417",
  colorScheme: "dark",
}

const description = "Sri Lanka's premier online computer and electronics store"

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description,
    url: "/",
    locale: storeConfig.locale.replace("-", "_"),
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`dark ${plexSans.variable} ${plexMono.variable}`}
      data-scroll-behavior="smooth"
    >
      {/* suppressHydrationWarning: some browser extensions add inline styles to <body> before React loads */}
      <body
        className="min-h-screen bg-background text-foreground antialiased"
        suppressHydrationWarning
      >
        <StoreProvider>{children}</StoreProvider>
        <Toaster position="top-center" richColors theme="dark" />
      </body>
    </html>
  )
}