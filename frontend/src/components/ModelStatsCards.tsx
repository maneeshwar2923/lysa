"use client";

import { CheckCircle2, Cpu, Zap } from "lucide-react";

export default function ModelStatsCards() {
  return (
    <section className="py-20 md:py-28 border-b border-line bg-transparent">
      <div className="max-w-5xl mx-auto px-6">
        
        {/* Section Header */}
        <div className="max-w-xl mb-16">
          <p className="text-xs code-font text-fog uppercase tracking-widest font-semibold mb-2">
            04 / Model Architecture Specs
          </p>
          <h2 className="text-3xl md:text-4xl font-normal tracking-tight text-ink">
            Designed for high precision & minimal parameter redundancy.
          </h2>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          
          {/* Card 1: ly-sa m1 */}
          <div className="p-8 rounded-md bg-white/90 backdrop-blur-sm border border-ink shadow-subtle relative flex flex-col justify-between">
            <div className="absolute top-6 right-6">
              <span className="px-2.5 py-1 text-[11px] code-font font-semibold bg-ink text-paper rounded">
                SHIPPING NOW
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-2">
                <Cpu className="w-5 h-5 text-ink" />
                <h3 className="lysa-wordmark text-3xl font-normal text-ink">ly-sa m1</h3>
              </div>
              <p className="text-xs code-font text-graphite mb-6">134.5M Parameters · 12 Layers</p>

              <dl className="grid grid-cols-2 gap-4 pt-4 border-t border-line/60 code-font text-xs">
                <div>
                  <dt className="text-fog">Transformer Layers</dt>
                  <dd className="text-sm font-semibold text-ink mt-0.5">12</dd>
                </div>
                <div>
                  <dt className="text-fog">Attention Heads</dt>
                  <dd className="text-sm font-semibold text-ink mt-0.5">12</dd>
                </div>
                <div>
                  <dt className="text-fog">Embedding Dim</dt>
                  <dd className="text-sm font-semibold text-ink mt-0.5">768</dd>
                </div>
                <div>
                  <dt className="text-fog">Context Window</dt>
                  <dd className="text-sm font-semibold text-ink mt-0.5">512 Tokens</dd>
                </div>
                <div>
                  <dt className="text-fog">BPE Vocabulary</dt>
                  <dd className="text-sm font-semibold text-ink mt-0.5">32,000 Tokens</dd>
                </div>
                <div>
                  <dt className="text-fog">Pass Rate vs GPT-2</dt>
                  <dd className="text-sm font-semibold text-ink mt-0.5">82% vs 0%</dd>
                </div>
              </dl>
            </div>

            <div className="mt-8 pt-4 border-t border-line/60 text-xs text-graphite flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-ink flex-shrink-0" />
              <span>Weight Tying (Embedding ↔ Output Projection) saves params</span>
            </div>
          </div>

          {/* Card 2: ly-sa m2 */}
          <div className="p-8 rounded-md bg-white/90 backdrop-blur-sm border border-line relative flex flex-col justify-between shadow-subtle">
            <div className="absolute top-6 right-6">
              <span className="px-2.5 py-1 text-[11px] code-font font-semibold bg-mist text-graphite border border-line rounded">
                TRAINING IN PROGRESS
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-5 h-5 text-graphite" />
                <h3 className="lysa-wordmark text-3xl font-normal text-ink">ly-sa m2</h3>
              </div>
              <p className="text-xs code-font text-graphite mb-6">368M Parameters · 24 Layers</p>

              <dl className="grid grid-cols-2 gap-4 pt-4 border-t border-line/60 code-font text-xs">
                <div>
                  <dt className="text-fog">Transformer Layers</dt>
                  <dd className="text-sm font-semibold text-ink mt-0.5">24</dd>
                </div>
                <div>
                  <dt className="text-fog">Attention Heads</dt>
                  <dd className="text-sm font-semibold text-ink mt-0.5">16</dd>
                </div>
                <div>
                  <dt className="text-fog">Embedding Dim</dt>
                  <dd className="text-sm font-semibold text-ink mt-0.5">1,024</dd>
                </div>
                <div>
                  <dt className="text-fog">Context Window</dt>
                  <dd className="text-sm font-semibold text-ink mt-0.5">512 Tokens</dd>
                </div>
                <div>
                  <dt className="text-fog">BPE Vocabulary</dt>
                  <dd className="text-sm font-semibold text-ink mt-0.5">32,000 Tokens</dd>
                </div>
                <div>
                  <dt className="text-fog">Target Hardware</dt>
                  <dd className="text-sm font-semibold text-ink mt-0.5">Apple MLX</dd>
                </div>
              </dl>
            </div>

            <div className="mt-8 pt-4 border-t border-line/60 text-xs text-graphite flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-graphite flex-shrink-0" />
              <span>Custom BPE Tokenizer trained exclusively on clean Python corpus</span>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
