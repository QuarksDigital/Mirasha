import type { Metadata } from "next";
import AccountView from "@/components/account/AccountView";
import { getProducts, getSettings } from "@/lib/api";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default async function AccountPage() {
  const [products, settings] = await Promise.all([getProducts(), getSettings()]);
  return (
    <div className="pt-[var(--nav)]">
      <div className="container-x !max-w-[1840px] pb-32 pt-8 md:pt-10">
        <AccountView products={products} settings={settings} />
      </div>
    </div>
  );
}
