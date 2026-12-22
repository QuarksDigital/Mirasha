import { getPosts, getProducts } from "@/lib/api";
import { toSearchPost, toSearchProduct } from "@/lib/search";

/** Everything the navbar search looks through; fetched once, when someone first opens the search. */
export async function GET() {
  const [products, posts] = await Promise.all([getProducts(), getPosts()]);
  return Response.json({ products: products.map(toSearchProduct), posts: posts.map(toSearchPost) });
}
