"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Terminal } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  const isPlayground = pathname === "/playground";

  return (
    <header className="sticky top-0 z-50 bg-paper/95 backdrop-blur-md border-b border-line transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <span className="lysa-wordmark text-2xl font-normal text-ink group-hover:opacity-80 transition-opacity">
            ly-sa
          </span>
          <span className="text-[10px] code-font px-2 py-0.5 rounded-md bg-mist border border-line text-graphite font-semibold">
            m1 (134.5M)
          </span>
        </Link>

        {!isPlayground ? (
          <nav className="flex items-center gap-6">
            <a href="#problem" className="text-xs text-graphite hover:text-ink transition-colors font-medium hidden sm:block">
              Problem
            </a>
            <a href="#possibility" className="text-xs text-graphite hover:text-ink transition-colors font-medium hidden sm:block">
              Training
            </a>
            <a href="#architecture" className="text-xs text-graphite hover:text-ink transition-colors font-medium hidden sm:block">
              Architecture
            </a>
            <a href="#results" className="text-xs text-graphite hover:text-ink transition-colors font-medium hidden sm:block">
              Results
            </a>
            <Link
              href="/playground"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-black rounded-full hover:bg-gray-800 transition-all shadow-sm"
            >
              <span>Try Model</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </nav>
        ) : (
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="text-xs text-graphite hover:text-ink transition-colors font-medium flex items-center gap-1"
            >
              ← Overview
            </Link>
            <div className="h-3 w-[1px] bg-line" />
            <span className="text-xs code-font text-fog flex items-center gap-1">
              <Terminal className="w-3.5 h-3.5 text-ink inline" />
              <span>playground</span>
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
