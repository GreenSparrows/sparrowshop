import ProductCard from "@/components/ProductCard";
import SectionHeader from "@/components/SectionHeader";
import type { ShopProduct } from "@/data/products";

export default function ProductGrid({ id, title, products, href = "/products" }: { id: string; title: string; products: ShopProduct[]; href?: string }) {
  if (!products.length) return null;
  return (
    <section id={id}>
      <SectionHeader title={title} href={href} />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
