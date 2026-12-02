"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";

interface EvalRow {
  metric: string;
  lysaScore: number;
  gpt2Score: number;
}

const EVAL_DATA: EvalRow[] = [
  { metric: "Syntax Correctness", lysaScore: 100, gpt2Score: 0 },
  { metric: "Logical Coherence", lysaScore: 80, gpt2Score: 0 },
  { metric: "Docstring Present", lysaScore: 80, gpt2Score: 0 },
  { metric: "Exception Handling", lysaScore: 60, gpt2Score: 0 },
  { metric: "Topic Relevance", lysaScore: 90, gpt2Score: 0 },
];

export default function ResultsTable() {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 300);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section id="results" className="py-20 md:py-28 border-b border-line bg-transparent">
      <div className="max-w-5xl mx-auto px-6">
        
        {/* Section Title */}
        <div className="max-w-xl mb-16">
          <p className="text-xs code-font text-fog uppercase tracking-widest font-semibold mb-2">
            05 / Empirical Evaluation
          </p>
          <h2 className="text-3xl md:text-4xl font-normal tracking-tight text-ink mb-4">
            Benchmark results against baseline architectures.
          </h2>
          <p className="text-sm text-graphite">
            Evaluating syntactical validity, logical reasoning, and defensive coding standards across identical prompts.
          </p>
        </div>

        {/* Table Container */}
        <div className="rounded-md border border-line bg-white/90 backdrop-blur-sm overflow-hidden shadow-subtle mb-6">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-mist/50 code-font text-xs text-graphite">
                <th className="py-4 px-6 font-semibold">Evaluation Metric</th>
                <th className="py-4 px-6 font-semibold text-ink w-1/3">
                  ly-sa m1 (134.5M)
                </th>
                <th className="py-4 px-6 font-semibold text-fog w-1/3">
                  GPT-2 Baseline (117M)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60 text-sm">
              {EVAL_DATA.map((row, idx) => (
                <tr key={idx} className="hover:bg-mist/20 transition-colors">
                  <td className="py-4 px-6 font-medium text-ink">
                    {row.metric}
                  </td>
                  
                  {/* Lysa Score */}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-full bg-mist h-2 rounded-full overflow-hidden max-w-[120px]">
                        <div
                          className="bg-ink h-full transition-all duration-1000 ease-out rounded-full"
                          style={{ width: animated ? `${row.lysaScore}%` : "0%" }}
                        />
                      </div>
                      <span className="code-font text-xs font-semibold text-ink">
                        {row.lysaScore}%
                      </span>
                    </div>
                  </td>

                  {/* GPT-2 Score */}
                  <td className="py-4 px-6 text-fog">
                    <div className="flex items-center gap-2 code-font text-xs">
                      <X className="w-4 h-4 text-fog" />
                      <span>{row.gpt2Score}% (Failed)</span>
                    </div>
                  </td>
                </tr>
              ))}

              {/* Overall Total Row */}
              <tr className="bg-mist/30 font-semibold border-t-2 border-ink">
                <td className="py-4 px-6 text-ink code-font">
                  Overall Aggregate Pass Rate
                </td>
                <td className="py-4 px-6">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-ink text-paper rounded text-sm code-font">
                    <Check className="w-4 h-4" />
                    <span>82% Aggregate</span>
                  </div>
                </td>
                <td className="py-4 px-6 text-fog code-font text-xs">
                  0% Aggregate
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Caption */}
        <p className="text-xs text-graphite italic max-w-2xl">
          * Caption: GPT-2 generates English prose mixed with broken Python syntax on every prompt; ly-sa produces syntactically valid, parseable Python code on every prompt.
        </p>

      </div>
    </section>
  );
}
