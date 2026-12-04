"use client";

import { Heart } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { addToWishlist, toggleWishlist } from "@/engine/api/wishlist";
import { usePathname, useRouter } from "next/navigation";
import { LoginModal } from "@/engine/components/auth/LoginModal";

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
  const [showLogin, setShowLogin] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const closeLogin = useCallback(() => setShowLogin(false), []);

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
        // Visitor isn't signed in: ask them to log in, then save it for them.
        if (result.error === "Not logged in") setShowLogin(true);
      }
    } catch {
      setWishlisted((prev) => !prev);
    } finally {
      setLoading(false);
    }
  }

  /** After logging in from the popup, add this product straight away. */
  async function handleLoggedIn() {
    const result = await addToWishlist(productId, pathname);
    setShowLogin(false);
    if (result?.error) {
      toast.error("You're logged in, but we couldn't save this item. Please try again.");
    } else {
      setWishlisted(true);
      toast.success("Saved to your wishlist");
    }
    // Refresh server-rendered parts (header, other hearts) for the new session.
    router.refresh();
  }

  const loginModal = (
    <LoginModal
      open={showLogin}
      onClose={closeLogin}
      onSuccess={handleLoggedIn}
      title="Log in to save items"
      message="Sign in to add this to your wishlist and find it again on any device."
    />
  );

  if (variant === "detail") {
    return (
      <>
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
      {loginModal}
      </>
    );
  }

  return (
    <>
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
    {loginModal}
    </>
  );
}
