"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, Heart, ShoppingCart, Star } from "lucide-react";
import SmartImage from "@/components/SmartImage";
import { useStore } from "@/context/StoreContext";
import {
  discountPercent,
  formatPrice,
  formatReviews,
  hasVariants,
  isColourOption,
  offerFor,
  productUrl,
  totalStock,
  type ShopProduct,
} from "@/data/products";

export function DiscountBadge({ price, mrp, className = "" }: { price: number; mrp: number; className?: string }) {
  const pct = discountPercent({ price, mrp });
  if (pct <= 0) return null;
  return (
    <span className={`rounded-full bg-aura-terracotta px-2.5 py-1 text-[11px] font-bold leading-none text-white shadow-sm ${className}`}>
      {pct}% OFF
    </span>
  );
}

export function Rating({ product }: { product: { rating: number; reviews: number } }) {
  if (!product.rating) return null;
  return (
    <div className="flex items-center gap-1.5 text-xs">
      <span className="inline-flex items-center gap-0.5 rounded-md bg-aura-emerald px-1.5 py-0.5 font-bold text-white">
        {product.rating.toFixed(1)} <Star className="h-3 w-3 fill-current" />
      </span>
      <span className="text-aura-muted">({formatReviews(product.reviews)})</span>
    </div>
  );
}

export function Price({ price, mrp, from = false, large = false }: { price: number; mrp: number; from?: boolean; large?: boolean }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-1.5">
      {from && <span className="text-xs font-medium text-aura-muted">from</span>}
      <span className={`font-extrabold text-aura-price ${large ? "text-2xl" : "text-base sm:text-lg"}`}>{formatPrice(price)}</span>
      {mrp > price && <span className={`text-aura-muted line-through ${large ? "text-base" : "text-xs sm:text-sm"}`}>{formatPrice(mrp)}</span>}
    </div>
  );
}

/**
 * Small square cart button. Products with options (colour, size…) link to the
 * product page instead, because the shopper has to pick an option first.
 */
export function AddButton({ product, className = "" }: { product: ShopProduct; className?: string }) {
  const { addToCart, qtyInCart, cart } = useStore();
  const [justAdded, setJustAdded] = useState(false);
  const soldOut = totalStock(product) <= 0;
  const base = `relative grid h-10 w-10 shrink-0 place-items-center rounded-md text-white shadow-md transition active:scale-95 ${className}`;

  if (soldOut)
    return (
      <span className={`${base} cursor-not-allowed bg-black/15 shadow-none`} title="Sold out" aria-label="Sold out">
        <ShoppingCart className="h-[18px] w-[18px]" />
      </span>
    );

  if (hasVariants(product)) {
    const inBag = cart.filter((l) => l.productId === product.id).reduce((s, l) => s + l.qty, 0);
    return (
      <Link href={productUrl(product)} aria-label={`Choose options for ${product.title}`} className={`${base} bg-aura-emerald hover:bg-aura-terracotta`}>
        <ChevronRight className="h-5 w-5" />
        {inBag > 0 && <QtyBubble n={inBag} />}
      </Link>
    );
  }

  const qty = qtyInCart(product.id);
  return (
    <button
      onClick={() => {
        if (addToCart(product)) {
          setJustAdded(true);
          window.setTimeout(() => setJustAdded(false), 1100);
        }
      }}
      aria-label={`Add ${product.title} to bag`}
      className={`${base} ${justAdded ? "bg-aura-terracotta" : "bg-aura-emerald hover:bg-aura-terracotta"}`}
    >
      {justAdded ? <Check className="h-5 w-5" /> : <ShoppingCart className="h-[18px] w-[18px]" />}
      {qty > 0 && <QtyBubble n={qty} />}
    </button>
  );
}

const QtyBubble = ({ n }: { n: number }) => (
  <span className="absolute -right-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-aura-emerald ring-1 ring-aura-emerald/30">
    {n}
  </span>
);

export function WishlistButton({ product, className = "" }: { product: ShopProduct; className?: string }) {
  const { isWishlisted, toggleWishlist } = useStore();
  const on = isWishlisted(product.id);
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        toggleWishlist(product);
      }}
      aria-pressed={on}
      aria-label={on ? "Remove from wishlist" : "Add to wishlist"}
      className={`grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-sm ring-1 ring-black/5 backdrop-blur transition hover:scale-110 ${
        on ? "text-rose-500" : "text-aura-muted hover:text-rose-500"
      } ${className}`}
    >
      <Heart className={`h-[18px] w-[18px] transition ${on ? "fill-rose-500" : ""}`} />
    </button>
  );
}

/** Tiny colour dots under the title, like most fashion stores */
export function SwatchRow({ product }: { product: ShopProduct }) {
  const opt = product.options.find(isColourOption);
  if (!opt) return null;
  return (
    <div className="mt-1.5 flex items-center gap-1" aria-label={`${opt.values.length} colours`}>
      {opt.values.slice(0, 5).map((v) => (
        <span key={v.label} title={v.label} className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10" style={{ background: v.hex ?? "#ddd" }} />
      ))}
      {opt.values.length > 5 && <span className="text-[11px] text-aura-muted">+{opt.values.length - 5}</span>}
    </div>
  );
}

export default function ProductCard({ product }: { product: ShopProduct }) {
  const offer = offerFor(product);
  const stock = totalStock(product);
  const soldOut = stock <= 0;
  const href = productUrl(product);

  return (
    <article className="group relative flex h-full flex-col rounded-lg border border-aura-line bg-white p-2.5 transition duration-200 hover:-translate-y-1 hover:border-transparent hover:shadow-xl hover:shadow-black/[0.06] sm:p-4">
      <DiscountBadge price={offer.price} mrp={offer.mrp} className="absolute left-2.5 top-2.5 z-10 sm:left-4 sm:top-4" />
      <WishlistButton
        product={product}
        className="absolute right-2.5 top-2.5 z-10 sm:right-4 sm:top-4 lg:opacity-0 lg:group-hover:opacity-100 lg:aria-pressed:opacity-100"
      />

      <Link href={href} className="mb-3 block overflow-hidden rounded-md bg-[#F6F4EF]" tabIndex={-1} aria-hidden>
        <div className="relative">
          <SmartImage
            src={product.image}
            alt={product.title}
            category={product.category}
            className={`aspect-square w-full transition duration-500 group-hover:scale-105 ${soldOut ? "opacity-60 grayscale-[40%]" : ""}`}
          />
          {soldOut ? (
            <span className="absolute inset-x-0 bottom-2 mx-auto w-fit rounded-full bg-aura-ink/85 px-3 py-1 text-[11px] font-bold text-white">Sold out</span>
          ) : stock <= 5 ? (
            <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-aura-terracotta-dark">Only {stock} left</span>
          ) : null}
        </div>
      </Link>

      <h3 className="line-clamp-2 min-h-[2.5rem] text-[13px] font-medium leading-5 text-aura-ink sm:text-sm">
        <Link href={href} className="after:absolute after:inset-0 after:content-[''] focus:outline-none">
          {product.title}
        </Link>
      </h3>
      <div className="mt-1.5">
        <Rating product={product} />
      </div>
      <SwatchRow product={product} />

      <div className="relative z-10 mt-auto flex items-end justify-between gap-2 pt-3">
        <Price price={offer.price} mrp={offer.mrp} from={offer.from} />
        <AddButton product={product} />
      </div>
    </article>
  );
}
