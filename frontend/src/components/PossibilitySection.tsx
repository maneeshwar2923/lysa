"use client";

import { Laptop, Database, Sparkles } from "lucide-react";

export default function PossibilitySection() {
  return (
    <section id="possibility" className="py-20 md:py-28 border-b border-line bg-transparent">
      <div className="max-w-5xl mx-auto px-6">
        
        <div className="max-w-2xl mx-auto text-center mb-16">
          <p className="text-xs code-font text-fog uppercase tracking-widest font-semibold mb-2">
            02 / Training Philosophy
          </p>
          <h2 className="text-3xl md:text-5xl font-normal tracking-tight text-ink mb-6">
            "Is this even possible on a consumer laptop?"
          </h2>
          <p className="text-base text-graphite leading-relaxed">
            Conventional wisdom dictates that training language models requires massive data centers and clusters of cloud GPUs. Lysa proves that rigorous data curation enables high-capability domain-specific models on consumer hardware.
          </p>
        </div>

        {/* 3 Key Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          
          <div className="p-6 rounded-md bg-white/90 backdrop-blur-sm border border-line shadow-subtle">
            <div className="p-2.5 rounded bg-mist text-ink w-fit mb-4">
              <Laptop className="w-5 h-5" />
            </div>
            <h3 className="text-base font-medium text-ink mb-2">Apple MLX Framework</h3>
            <p className="text-xs text-graphite leading-relaxed">
              Leveraged Apple's native MLX machine learning framework to utilize unified memory on an Apple M5 Pro chip without discrete GPUs or CUDA infrastructure.
            </p>
          </div>

          <div className="p-6 rounded-md bg-white/90 backdrop-blur-sm border border-line shadow-subtle">
            <div className="p-2.5 rounded bg-mist text-ink w-fit mb-4">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="text-base font-medium text-ink mb-2">Microsoft Phi-1 Principle</h3>
            <p className="text-xs text-graphite leading-relaxed">
              Inspired by Microsoft's research showing a 1.3B model trained on textbook-quality data outperformed models 10x its size. <strong className="text-ink">Data quality beats model size.</strong>
            </p>
          </div>

          <div className="p-6 rounded-md bg-white/90 backdrop-blur-sm border border-line shadow-subtle">
            <div className="p-2.5 rounded bg-mist text-ink w-fit mb-4">
              <Database className="w-5 h-5" />
            </div>
            <h3 className="text-base font-medium text-ink mb-2">Strict Quality Filter</h3>
            <p className="text-xs text-graphite leading-relaxed">
              Filtered 169,067 Python files across 6 sources. <strong className="text-ink">60% of raw files were rejected</strong> to ensure pristine syntax, safety, and docstring coverage.
            </p>
          </div>

        </div>

        {/* Training Stat Row */}
        <div className="p-6 rounded-md bg-white/90 backdrop-blur-sm border border-line flex flex-col md:flex-row items-center justify-between gap-6 code-font shadow-subtle">
          
          <div className="flex items-center gap-4 text-left w-full md:w-auto">
            <span className="text-xs px-2 py-1 bg-ink text-paper rounded font-medium">m1</span>
            <div>
              <div className="text-xs text-graphite">ly-sa m1 (Shipping)</div>
              <div className="text-sm font-semibold text-ink">134.5M Params · 9 Hours · 50,000 Steps</div>
            </div>
          </div>

          <div className="h-8 w-[1px] bg-line hidden md:block" />

          <div className="flex items-center gap-4 text-left w-full md:w-auto">
            <span className="text-xs px-2 py-1 bg-mist text-graphite border border-line rounded font-medium">m2</span>
            <div>
              <div className="text-xs text-graphite">ly-sa m2 (Training)</div>
              <div className="text-sm font-semibold text-ink">368M Params · 24 Layers · 1,024 Dim</div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
