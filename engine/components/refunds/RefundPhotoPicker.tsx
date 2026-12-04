"use client"

import { useRef, useState } from "react"
import { Camera, X, Loader2 } from "lucide-react"
import { MAX_REFUND_PHOTOS, MAX_REFUND_PHOTO_BYTES } from "@/lib/refund-photos"

export type PickedPhoto = { id: string; file: File; previewUrl: string }

const MAX_EDGE = 1600
const QUALITY = 0.82

/**
 * Shrinks a photo in the browser to a JPEG no wider/taller than 1600px, so a
 * 6 MB phone photo uploads as a few hundred KB on mobile data. This also
 * strips EXIF metadata (e.g. GPS location) because the canvas re-encodes it.
 */
async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("no canvas")
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  const blob: Blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/jpeg", QUALITY)
  )
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" })
}

export function RefundPhotoPicker({
  photos,
  onChange,
  required,
  tip,
}: {
  photos: PickedPhoto[]
  onChange: (photos: PickedPhoto[]) => void
  required: boolean
  tip?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFiles(list: FileList | null) {
    if (!list || list.length === 0) return
    setError(null)
    const room = MAX_REFUND_PHOTOS - photos.length
    const chosen = Array.from(list).slice(0, room)
    if (list.length > room) setError(`You can add up to ${MAX_REFUND_PHOTOS} photos.`)

    setBusy(true)
    const added: PickedPhoto[] = []
    for (const original of chosen) {
      if (!original.type.startsWith("image/")) {
        setError("Please choose image files only.")
        continue
      }
      try {
        const file = await shrink(original)
        if (file.size > MAX_REFUND_PHOTO_BYTES) {
          setError("One photo is still too large after resizing. Try a different photo.")
          continue
        }
        added.push({ id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file) })
      } catch {
        setError("One photo couldn't be read. Please use a JPG or PNG photo.")
      }
    }
    onChange([...photos, ...added])
    setBusy(false)
    if (inputRef.current) inputRef.current.value = ""
  }

  function remove(id: string) {
    const p = photos.find((x) => x.id === id)
    if (p) URL.revokeObjectURL(p.previewUrl)
    onChange(photos.filter((x) => x.id !== id))
  }

  return (
    <div className="mt-4">
      <p className="text-sm font-medium text-foreground">
        Photos {required ? <span className="text-primary">(required)</span> : <span className="text-muted-foreground">(optional)</span>}
      </p>
      {tip && <p className="mt-1 text-xs text-muted-foreground">{tip}</p>}

      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {photos.map((p) => (
          <div key={p.id} className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
            <img src={p.previewUrl} alt="Refund evidence" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => remove(p.id)}
              aria-label="Remove photo"
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-foreground hover:bg-background"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}

        {photos.length < MAX_REFUND_PHOTOS && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-xs text-muted-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
            {busy ? "Adding…" : "Add photo"}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      <p className="mt-2 text-xs text-muted-foreground">
        Up to {MAX_REFUND_PHOTOS} photos. Only our team can see them, and they&apos;re deleted 90 days after your refund is closed.
      </p>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  )
}
