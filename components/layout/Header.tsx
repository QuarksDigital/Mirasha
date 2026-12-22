"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import AddressPicker from "./AddressPicker";
import SearchBox from "./SearchBox";
import Icon from "@/components/ui/Icon";
import { useCart } from "@/components/providers/CartProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { Expand } from "@/components/ui/Motion";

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
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const iconButton = "relative flex h-12 w-10 items-center justify-center rounded-full transition hover:bg-current/10 md:w-12";

  return (
    <header className="site-header fixed inset-x-0 top-0 z-50 border-b border-black/5 bg-white/80 text-ink backdrop-blur-xl backdrop-saturate-150 touch-solid">
      <Suspense>
        <OnNavigate onNavigate={closeMenu} />
      </Suspense>
      <div className="flex h-14 items-center gap-1.5 pl-4 pr-1.5 md:h-16 md:gap-4 md:pl-8 md:pr-4">
        <Link href="/" aria-label="Mirasha home" className="shrink-0">
          <Logo height={24} />
        </Link>
        <AddressPicker className="max-w-[150px] max-md:-ml-1 max-md:px-1 md:max-w-[190px]" />
        <SearchBox className="hidden min-w-0 flex-1 md:block" />

        <nav className="hidden shrink-0 items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-lg px-3 py-2 text-[15px] font-medium transition hover:bg-current/10">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center md:ml-0">
          <Link href={user ? "/account" : "/login"} className={iconButton} aria-label={user ? "Your account" : "Sign in"}>
            <Icon name="user" className="h-[26px] w-[26px] md:h-7 md:w-7" />
          </Link>
          <button type="button" data-origin="cart" onClick={open} className={iconButton} aria-label={`Open cart, ${ready ? count : 0} items`}>
            <Icon name="cart" className="h-[26px] w-[26px] md:h-7 md:w-7" />
            {ready && count > 0 && (
              <span className="absolute right-0 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#e9b949] px-1 text-[11px] font-bold text-[#1d1d1f]">{count}</span>
            )}
          </button>
          <button type="button" onClick={() => setMenuOpen(!menuOpen)} className="flex h-12 w-9 items-center justify-center rounded-full md:hidden" aria-expanded={menuOpen} aria-label="Toggle menu">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 9h16M4 15h16" />}
            </svg>
          </button>
        </div>
      </div>
      <div className="px-4 pb-3 md:hidden">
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
