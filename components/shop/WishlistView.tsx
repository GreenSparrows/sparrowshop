"use client";

import Link from "next/link";
import { Heart, LoaderCircle } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import { useStore } from "@/context/StoreContext";

export default function WishlistView() {
  const { wishlist, productById, cartReady } = useStore();
  const items = [...wishlist].map(productById).filter((p): p is NonNullable<typeof p> => !!p);

  if (!cartReady)
    return (
      <main className="grid min-h-[50vh] place-items-center">
        <LoaderCircle className="h-7 w-7 animate-spin text-aura-emerald" />
      </main>
    );

  return (
    <main className="mx-auto max-w-[1320px] px-3 pb-10 pt-5 sm:px-4 lg:px-6">
      <h1 className="mb-4 text-xl font-bold text-aura-ink sm:text-2xl">
        My Wishlist <span className="text-base font-medium text-aura-muted">({items.length})</span>
      </h1>
      {items.length ? (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="mx-auto max-w-md py-16 text-center">
          <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-aura-blush text-rose-500">
            <Heart className="h-9 w-9" />
          </span>
          <p className="mt-5 text-lg font-bold text-aura-ink">No saved items yet</p>
          <p className="mt-1 text-sm text-aura-muted">Tap the heart on any product to save it here.</p>
          <Link href="/products" className="mt-6 inline-block rounded-lg bg-aura-terracotta px-6 py-3 text-sm font-bold text-white">
            Explore products
          </Link>
        </div>
      )}
    </main>
  );
}
