// Refund evidence photo rules, shared by the request form (client) and the
// server action. No imports on purpose, so it is safe in client bundles.

export const MAX_REFUND_PHOTOS = 5
/** Per photo, after the browser has shrunk it. Matches the bucket's limit. */
export const MAX_REFUND_PHOTO_BYTES = 2 * 1024 * 1024
export const ALLOWED_REFUND_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"]
/** Photos are kept this long after a refund closes, then deleted. */
export const REFUND_PHOTO_RETENTION_DAYS = 90

/** Reasons where we can't judge the claim without seeing it. */
export const PHOTO_REQUIRED_REASONS = ["DEFECTIVE", "DAMAGED_IN_DELIVERY", "WRONG_ITEM"]

export const PHOTO_TIPS: Record<string, string> = {
  DEFECTIVE:
    "Show the fault: the error message, blank screen, or physical defect. Include the serial number sticker if you can.",
  DAMAGED_IN_DELIVERY:
    "Show the damage up close, plus the outer box and shipping label as you received it.",
  WRONG_ITEM:
    "Show the item you received, its model and serial number sticker, and the box label.",
}
