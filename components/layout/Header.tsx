"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";
import Logo from "./Logo";
import SearchBox from "./SearchBox";
import Icon from "@/components/ui/Icon";
import { useCart } from "@/components/providers/CartProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { Expand } from "@/components/ui/Motion";
import { useKeepTypedAddress } from "@/lib/delivery";

const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/offers", label: "Offers" },
];

/** Runs `onNavigate` whenever the page changes. Kept apart so the header itself never waits for the URL. */
function OnNavigate({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  useEffect(onNavigate, [pathname, onNavigate]);
  return null;
}

export default function Header({ marquee }: { marquee?: React.ReactNode }) {
  const { count, open, ready } = useCart();
  const { user } = useAuth();
  const lenis = useLenis();
  useKeepTypedAddress(); // an address typed before signing in moves to the account
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const iconButton = "relative flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-current/10";

  return (
    <header className="site-header fixed inset-x-0 top-0 z-50 border-b border-black/5 bg-white/80 text-ink backdrop-blur-xl backdrop-saturate-150 touch-solid">
      <Suspense>
        <OnNavigate onNavigate={closeMenu} />
      </Suspense>
      <div className="flex h-12 items-center gap-1.5 pl-4 pr-1.5 md:h-14 md:gap-4 md:pl-8 md:pr-5">
        <Link
          href="/"
          aria-label="Mirasha home"
          className="shrink-0"
          onClick={(e) => {
            // already on the home page: go back up, the link alone would do nothing
            if (window.location.pathname !== "/" || e.ctrlKey || e.metaKey || e.shiftKey || !lenis) return;
            e.preventDefault();
            lenis.scrollTo(0, { duration: 1.4, force: true });
          }}
        >
          <Logo height={21} />
        </Link>
        <SearchBox className="ml-auto hidden w-full min-w-0 max-w-[340px] md:block" />

        <nav className="hidden shrink-0 items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-lg px-2.5 py-1.5 text-[14px] font-medium transition hover:bg-current/10">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center md:ml-0">
          <Link href={user ? "/account" : "/login"} className={iconButton} aria-label={user ? "Your account" : "Sign in"}>
            <Icon name="user" className="h-[23px] w-[23px]" />
          </Link>
          <button type="button" data-origin="cart" onClick={open} className={iconButton} aria-label={`Open cart, ${ready ? count : 0} items`}>
            <Icon name="cart" className="h-[23px] w-[23px]" />
            {ready && count > 0 && (
              <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e9b949] px-1 text-[10px] font-bold text-[#1d1d1f]">{count}</span>
            )}
          </button>
          <button type="button" onClick={() => setMenuOpen(!menuOpen)} className="flex h-10 w-9 items-center justify-center rounded-full md:hidden" aria-expanded={menuOpen} aria-label="Toggle menu">
            <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 9h16M4 15h16" />}
            </svg>
          </button>
        </div>
      </div>
      <div className="px-4 pb-2.5 md:hidden">
        <SearchBox />
      </div>

      {/* Offers band tucked under the nav: hidden over the hero, slides down once it's scrolled past */}
      {marquee && (
        <div className="header-marquee">
          <div className="min-h-0 overflow-hidden">{marquee}</div>
        </div>
      )}

      <Expand show={menuOpen} className="md:hidden">
        <nav className="container-x pb-6 pt-2" aria-label="Mobile">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="block py-3 text-2xl font-semibold tracking-tight">
              {item.label}
            </Link>
          ))}
          <Link href={user ? "/account" : "/login"} className="block py-3 text-2xl font-semibold tracking-tight">
            {user ? "Account" : "Sign in"}
          </Link>
        </nav>
      </Expand>
    </header>
  );
}
