"use client";

import Link from "next/link";
import { ArrowRight, ChevronDown, Cpu, ShieldCheck, BookOpen } from "lucide-react";
import AsciiBackground from "@/components/AsciiBackground";

export default function Hero() {
  return (
    <section className="relative pt-24 pb-20 md:pt-36 md:pb-28 border-b border-line/50 overflow-hidden bg-white">
      {/* ASCII Canvas Background - Scaled to match exact user marked region on left side */}
      <AsciiBackground
        imageSrc="/DSC02042.JPG"
        fontSize={10}
        backgroundColor="#ffffff"
        colors={["#0f172a", "#334155", "#64748b"]}
        contrast={1.4}
        brightness={0.0}
        enableDither={true}
        posterizeLevels={6}
        fit="contain"
        zoom={1.25}
        focusX={0.0}
        focusY={0.35}
        className="absolute inset-0 z-0 w-full h-full pointer-events-none opacity-90"
      />

      <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
        
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm border border-line text-xs font-medium text-graphite mb-8 shadow-subtle animate-fade-in">
          <span className="w-1.5 h-1.5 rounded-full bg-ink animate-pulse" />
          <span className="code-font text-[11px] font-semibold">ly-sa m1 · 134.5M Parameters</span>
          <span className="text-fog">|</span>
          <span>Apple MLX Trained</span>
        </div>

        {/* Wordmark & Main Headline */}
        <h1 className="text-6xl md:text-8xl font-normal tracking-tight text-ink mb-6">
          <span className="lysa-wordmark mr-3">ly-sa</span>
        </h1>
        
        <p className="text-2xl md:text-3xl font-normal text-ink max-w-2xl mx-auto leading-tight tracking-tight mb-6">
          A security-aware Python code generation model, trained from scratch.
        </p>

        {/* Sub-line */}
        <p className="text-base md:text-lg text-graphite max-w-xl mx-auto leading-relaxed mb-10">
          Every parameter trained from random initialization. On a consumer laptop. Not a wrapper around GPT.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <Link
            href="/playground"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-semibold text-white bg-black rounded-full hover:bg-gray-800 transition-all shadow-md group"
          >
            <span>Try the model</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <a
            href="#architecture"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-medium text-ink bg-white/90 backdrop-blur-sm border border-line rounded-full hover:bg-mist transition-colors shadow-subtle"
          >
            <span>Read how it works</span>
            <ChevronDown className="w-4 h-4" />
          </a>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto text-left pt-6 border-t border-line/60">
          <div className="p-5 rounded-md bg-white/90 backdrop-blur-sm border border-line/80 shadow-subtle hover:border-ink transition-all">
            <ShieldCheck className="w-5 h-5 text-ink mb-2" />
            <h3 className="text-sm font-semibold text-ink mb-1">CWE Security Aware</h3>
            <p className="text-xs text-graphite leading-normal">
              Detects and prevents top 20 Python vulnerabilities like SQL injection & insecure hashes.
            </p>
          </div>

          <div className="p-5 rounded-md bg-white/90 backdrop-blur-sm border border-line/80 shadow-subtle hover:border-ink transition-all">
            <BookOpen className="w-5 h-5 text-ink mb-2" />
            <h3 className="text-sm font-semibold text-ink mb-1">Pedagogy First</h3>
            <p className="text-xs text-graphite leading-normal">
              Pairs working code with plain-English reasoning and explicit trade-off explanations.
            </p>
          </div>

          <div className="p-5 rounded-md bg-white/90 backdrop-blur-sm border border-line/80 shadow-subtle hover:border-ink transition-all">
            <Cpu className="w-5 h-5 text-ink mb-2" />
            <h3 className="text-sm font-semibold text-ink mb-1">Laptop Trained</h3>
            <p className="text-xs text-graphite leading-normal">
              Trained entirely on an Apple M5 Pro laptop using MLX framework in 9 hours.
            </p>
          </div>
        </div>

      </div>
    </section>
  );
}
