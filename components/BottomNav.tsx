"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/app/dashboard", label: "Home", emoji: "🏠" },
  { href: "/app/history", label: "History", emoji: "📋" },
  { href: "/app/report", label: "Report", emoji: "📊" },
  { href: "/app/settings", label: "Settings", emoji: "⚙️" },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 pb-safe z-50">
      <div className="max-w-[480px] mx-auto flex">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-1 flex flex-col items-center justify-center py-2 min-h-[56px] transition-all duration-200 ${
                active ? "text-green-600" : "text-gray-400"
              }`}
            >
              <span className="text-xl mb-0.5">{item.emoji}</span>
              <span className={`text-xs font-medium ${active ? "text-green-600" : "text-gray-400"}`}>
                {item.label}
              </span>
              {active && <span className="absolute bottom-0 w-8 h-0.5 bg-green-600 rounded-full" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
