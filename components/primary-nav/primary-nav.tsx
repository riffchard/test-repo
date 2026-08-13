"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const links = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/settings", label: "Settings" },
];

export default function PrimaryNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // The drawer only exists below `sm`, where following a link means the user is done with it.
  useEffect(() => setOpen(false), [pathname]);

  return (
    <nav aria-label="Primary" className="ml-auto">
      <button
        type="button"
        aria-controls="primary-nav-links"
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((isOpen) => !isOpen)}
        className="inline-flex h-9 w-9 items-center justify-center border border-border text-foreground sm:hidden"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="h-5 w-5"
        >
          {open ? (
            <path d="M6 6l12 12M18 6L6 18" />
          ) : (
            <path d="M4 7h16M4 12h16M4 17h16" />
          )}
        </svg>
      </button>

      {/*
        One set of link nodes for both layouts: below `sm` the list is hidden until the
        hamburger opens it as a drawer, and from `sm` up it is a plain inline row.
        The drawer separates itself with a border rather than a shadow, so the shell
        stays flat.
      */}
      <ul
        id="primary-nav-links"
        className={
          open
            ? "absolute inset-x-0 top-full z-20 flex flex-col gap-1 border-b border-border bg-surface p-4 text-sm font-medium sm:static sm:z-auto sm:flex-row sm:items-center sm:border-0 sm:p-0"
            : "hidden text-sm font-medium sm:flex sm:flex-row sm:items-center sm:gap-1"
        }
      >
        {links.map(({ href, label }) => {
          const active = pathname === href;

          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "block bg-subtle px-3 py-2 text-foreground"
                    : "block px-3 py-2 text-muted hover:bg-subtle"
                }
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
