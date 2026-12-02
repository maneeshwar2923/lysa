"use client";

import Link from "next/link";
import { ArrowRight, Github } from "lucide-react";

export default function Footer() {
  return (
    <footer className="py-16 bg-transparent border-t border-line">
      <div className="max-w-5xl mx-auto px-6">

        {/* Footer CTA Box */}
        <div className="p-8 md:p-12 rounded-md bg-ink text-paper text-center mb-16 relative overflow-hidden shadow-subtle">
          <h2 className="lysa-wordmark text-4xl md:text-6xl font-normal mb-4">
            Experience ly-sa m1
          </h2>
          <p className="text-sm md:text-base text-mist/80 max-w-lg mx-auto mb-8 font-light">
            Generate secure, self-explaining Python code in a clean terminal-inspired environment.
          </p>

          <Link
            href="/playground"
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-ink bg-paper rounded-md hover:bg-mist transition-all shadow-subtle group"
          >
            <span>Try the model</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Bottom Metadata & Links */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-6 border-t border-line/60 text-xs text-fog code-font">
          <div>
            <span className="lysa-wordmark text-lg text-ink mr-2">ly-sa</span>
            <span>© 2026 CHRIST (Deemed to be University) · Trained from scratch, not an API wrapper.</span>
          </div>

          <div className="flex items-center gap-6">
            <a
              href="https://github.com/nitin30-git/lysa"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-ink transition-colors flex items-center gap-1 font-medium"
            >
              <Github className="w-3.5 h-3.5" />
              <span>GitHub</span>
            </a>
          </div>
        </div>

      </div>
    </footer>
  );
}
