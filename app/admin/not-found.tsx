import Link from "next/link"

export default function AdminNotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground/70 mb-3">
        404
      </p>
      <h1 className="text-xl font-semibold text-foreground mb-2">
        Not found
      </h1>
      <p className="text-sm text-muted-foreground mb-6">
        This record doesn&apos;t exist, or may have been deleted.
      </p>
      <Link
        href="/admin/dashboard"
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
      >
        Back to Dashboard
      </Link>
    </div>
  )
}
