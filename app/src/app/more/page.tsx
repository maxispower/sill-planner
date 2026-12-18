"use client";
import Link from "next/link";
import { NAV } from "@/components/Shell";
import { Icon } from "@/components/Icons";

export default function More() {
  const items = [...NAV.filter(n=>!["/","/calendar/","/room/","/dreams/"].includes(n.href)), { href: "/settings/", label: "Settings", icon: "settings" }];
  return (
    <div className="mx-auto max-w-[760px] px-4 sm:px-6 pt-8">
      <h1 className="font-serif text-[34px] tracking-tight">More</h1>
      <div className="card mt-5 divide-y divide-line overflow-hidden">
        {items.map((n) => (
          <Link key={n.href} href={n.href} className="flex items-center gap-3 px-5 py-4 hover:bg-soft/60">
            <span className="text-accent"><Icon name={n.icon} /></span> {n.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
