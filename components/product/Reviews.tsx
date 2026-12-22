import type { Product, Review } from "@/lib/types";

const Stars = ({ n }: { n: number }) => (
  <span className="text-gold" aria-label={`${n} out of 5 stars`}>
    {"★".repeat(Math.round(n))}
    <span className="text-line">{"★".repeat(5 - Math.round(n))}</span>
  </span>
);

/** Reviews written by people who bought the product and approved in the admin panel. */
export default function Reviews({ product, reviews }: { product: Product; reviews: Review[] }) {
  return (
    <section id="reviews" className="container-x mt-20 scroll-mt-28">
      <h2 className="headline text-3xl md:text-5xl">Customer reviews.</h2>
      {reviews.length === 0 ? (
        <p className="mt-4 text-muted">No reviews yet. Bought it? Write the first one from your order under My account.</p>
      ) : (
        <>
          <p className="mt-4 text-lg">
            <Stars n={product.rating} /> <span className="font-semibold">{product.rating.toFixed(1)}</span> <span className="text-muted">from {product.reviewCount.toLocaleString("en-IN")} {product.reviewCount === 1 ? "review" : "reviews"}</span>
          </p>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {reviews.map((r) => (
              <li key={r._id} className="rounded-[28px] bg-bone p-6">
                <Stars n={r.rating} />
                {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
                <p className="mt-2 whitespace-pre-line leading-relaxed">{r.text}</p>
                <p className="mt-4 text-sm text-muted">
                  {r.name} · Verified buyer · {new Date(r.at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
