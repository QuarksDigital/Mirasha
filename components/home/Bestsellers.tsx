import { T } from "@/components/edit/T";
import Link from "next/link";
import ProductCard from "@/components/product/ProductCard";
import Reveal from "@/components/ui/Reveal";
import SectionHead from "@/components/ui/SectionHead";
import type { Product } from "@/lib/types";

export default function Bestsellers({ products }: { products: Product[] }) {
  return (
    <Reveal as="section" className="py-24 md:py-36">
      <div className="container-x container-wide">
        <SectionHead
          eyebrow={<T k="home.bestsellers.eyebrow" d="Bestsellers" />}
          title={<T k="home.bestsellers.title" d="The ones people reorder." />}
          action={
            <Link href="/shop" className="link text-[17px]">
              <T k="home.bestsellers.link" d="Shop all products ›" />
            </Link>
          }
        />
        {products.length === 0 ? (
          <p className="text-muted">Products unavailable - start the API (backend) and refresh.</p>
        ) : (
          <div className="product-grid lg:grid-cols-4">
            {products.map((p) => (
              <div key={p.slug} data-reveal>
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        )}
      </div>
    </Reveal>
  );
}
