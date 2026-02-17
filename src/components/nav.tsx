"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/chat", label: "Chat" },
  { href: "/pricing", label: "Pricing" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="fixed top-0 z-50 flex h-14 w-full items-center border-b border-border bg-background/80 px-6 backdrop-blur-sm">
      <Link href="/" className="mr-8 text-lg font-semibold tracking-tight">
        <span className="text-primary">AI</span> Playground
      </Link>

      <div className="flex gap-1">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              pathname === link.href
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {link.label}
          </Link>
        ))}
      </div>

      <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
        Powered by
        <span className="font-semibold text-foreground">Kelviq</span>
      </div>
    </nav>
  );
}
