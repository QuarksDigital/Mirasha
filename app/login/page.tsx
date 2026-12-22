import type { Metadata } from "next";
import { Suspense } from "react";
import { getSettings } from "@/lib/api";
import AuthForm from "@/components/account/AuthForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage() {
  const { whatsappNumber } = await getSettings();
  return (
    <div className="flex min-h-[90svh] items-center pb-24 pt-[calc(var(--nav)+2.5rem)]">
      <div className="container-x">
        <Suspense fallback={<div className="mx-auto h-[520px] max-w-md animate-pulse rounded-[36px] bg-bone" />}>
          <AuthForm whatsappNumber={whatsappNumber} />
        </Suspense>
      </div>
    </div>
  );
}
