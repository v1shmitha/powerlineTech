"use client";

import { Heart } from "lucide-react";
import { useState } from "react";
import { toggleWishlist } from "@/engine/api/wishlist";
import { usePathname } from "next/navigation";

export function WishlistButton({
  productId,
  initialWishlisted,
  variant = "card",
}: {
  productId: string;
  initialWishlisted: boolean;
  variant?: "card" | "detail";
}) {
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [loading, setLoading] = useState(false);
  const pathname = usePathname();

  async function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (loading) return;

    setLoading(true);
    setWishlisted((prev) => !prev);

    try {
      const result = await toggleWishlist(productId, pathname);
      if (result?.error) {
        setWishlisted((prev) => !prev);
      }
    } catch {
      setWishlisted((prev) => !prev);
    } finally {
      setLoading(false);
    }
  }

  if (variant === "detail") {
    return (
      <button
        onClick={handleClick}
        disabled={loading}
        className="p-2 border border-border hover:border-primary transition-colors rounded-lg"
        aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
      >
        <Heart
          className={`h-5 w-5 transition-colors ${
            wishlisted ? "fill-primary text-primary" : "text-muted-foreground"
          }`}
        />
      </button>
    );
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className="p-2 rounded-full bg-background/90 hover:bg-background transition-colors"
      aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
    >
      <Heart
        className={`h-6 w-6 drop-shadow-sm transition-colors ${
          wishlisted
            ? "fill-primary text-primary"
            : "text-white/80 hover:text-white"
        }`}
      />
    </button>
  );
}
