"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Arrow, Wordmark } from "@/components/site-brand";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/case-studies", label: "Work" },
  { href: "/about", label: "About" },
  { href: "/business-card", label: "Business Card" },
];

export function SiteNavigation() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent | FocusEvent) {
      if (!nav.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const contact = (
    <Link href="/contact" className="site-button dark" onClick={() => setOpen(false)}>
      Let’s talk <Arrow />
    </Link>
  );

  return (
    <nav ref={nav} aria-label="Main" className="site-nav sticky top-0 z-50">
      <div className="site-width flex h-[72px] items-center justify-between gap-3 lg:h-[88px]">
        <Link href="/" className="flex" aria-label="Dazbeez home" onClick={() => setOpen(false)}>
          <Wordmark />
        </Link>
        <div className="ml-auto lg:hidden">{contact}</div>
        <button
          ref={toggle}
          className="grid size-10 place-items-center lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="site-links"
          onClick={() => setOpen(!open)}
        >
          <svg width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d={open ? "M5 5l16 16M21 5 5 21" : "M2 9h22M2 17h22"} />
          </svg>
        </button>
        <div id="site-links" className={`site-links ${open ? "flex" : "hidden"} lg:flex`}>
          {navLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              aria-current={pathname === href || pathname.startsWith(href + "/") ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </div>
        <div className="hidden lg:block">{contact}</div>
      </div>
    </nav>
  );
}
