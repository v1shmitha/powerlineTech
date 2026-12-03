import Link from "next/link"

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string
  updated: string
  children: React.ReactNode
}) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <span>/</span>
        <span className="text-foreground">{title}</span>
      </nav>

      <h1
        className="text-3xl md:text-4xl text-foreground mb-2"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {title}
      </h1>
      <p className="text-xs text-muted-foreground mb-10">Last updated: {updated}</p>

      <div className="space-y-6 text-sm text-foreground leading-relaxed [&_h2]:text-lg [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:font-medium [&_p]:text-muted-foreground [&_li]:text-muted-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1">
        {children}
      </div>
    </div>
  )
}
