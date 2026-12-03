import Link from "next/link"
import { ArrowLeft } from "lucide-react"

interface AdminBackLinkProps {
  href: string
  label: string
}

/** Consistent "← Back to …" link used at the top of every admin detail / new page. */
export function AdminBackLink({ href, label }: AdminBackLinkProps) {
  return (
    <div className="mb-6">
      <Link
        href={href}
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        {label}
      </Link>
    </div>
  )
}
