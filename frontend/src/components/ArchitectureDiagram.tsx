"use client";

import { useEffect, useState } from "react";
import { Terminal, Server, Cpu, FileJson, Layout } from "lucide-react";

export default function ArchitectureDiagram() {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 5);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  const steps = [
    {
      id: 1,
      title: "Prompt Input",
      subtitle: "React Frontend",
      desc: "User inputs prompt or signature in Playground UI",
      icon: Terminal,
    },
    {
      id: 2,
      title: "POST /generate",
      subtitle: "FastAPI Backend (:8001)",
      desc: "Validates schema & dispatches token generation request",
      icon: Server,
    },
    {
      id: 3,
      title: "ly-sa Inference",
      subtitle: "Apple MLX Engine",
      desc: "Transformer model predicts Python tokens & CWE notes",
      icon: Cpu,
    },
    {
      id: 4,
      title: "JSON Response",
      subtitle: "Structured Payload",
      desc: "Returns code, CWE references, plain English reasoning",
      icon: FileJson,
    },
    {
      id: 5,
      title: "Render & Feedback",
      subtitle: "Chat Thread + /feedback",
      desc: "Displays monospace code block & records rating",
      icon: Layout,
    },
  ];

  return (
    <section id="architecture" className="py-20 md:py-28 border-b border-line bg-transparent">
      <div className="max-w-5xl mx-auto px-6">
        
        {/* Section Title */}
        <div className="max-w-xl mb-16">
          <p className="text-xs code-font text-fog uppercase tracking-widest font-semibold mb-2">
            03 / Pipeline Architecture
          </p>
          <h2 className="text-3xl md:text-4xl font-normal tracking-tight text-ink mb-4">
            How Lysa processes requests end-to-end.
          </h2>
          <p className="text-sm text-graphite">
            An end-to-end async execution sequence linking Next.js, FastAPI, Apple MLX, and custom evaluation handlers.
          </p>
        </div>

        {/* Animated Horizontal Pipeline Container */}
        <div className="relative p-6 md:p-8 rounded-md bg-white/90 backdrop-blur-sm border border-line shadow-subtle">
          
          {/* Animated Progress Bar Line */}
          <div className="hidden lg:block absolute top-1/2 left-12 right-12 h-[2px] bg-line -translate-y-6">
            <div
              className="h-full bg-ink transition-all duration-700 ease-out"
              style={{ width: `${(activeStep / (steps.length - 1)) * 100}%` }}
            />
          </div>

          {/* Pipeline Step Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 relative z-10">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              const isActive = activeStep === idx;
              const isPast = activeStep > idx;

              return (
                <div
                  key={step.id}
                  onClick={() => setActiveStep(idx)}
                  className={`p-4 rounded-md border transition-all cursor-pointer ${
                    isActive
                      ? "bg-paper border-ink shadow-subtle ring-1 ring-ink scale-105"
                      : isPast
                      ? "bg-paper border-line text-ink"
                      : "bg-paper/60 border-line/60 text-fog"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`w-6 h-6 rounded flex items-center justify-center text-xs code-font font-semibold ${
                        isActive ? "bg-ink text-paper" : "bg-mist text-graphite"
                      }`}
                    >
                      0{step.id}
                    </span>
                    <Icon className={`w-4 h-4 ${isActive ? "text-ink" : "text-fog"}`} />
                  </div>

                  <h3 className="text-xs font-semibold text-ink mb-0.5">{step.title}</h3>
                  <p className="text-[11px] code-font text-graphite mb-2">{step.subtitle}</p>
                  <p className="text-[11px] text-fog leading-normal">{step.desc}</p>
                </div>
              );
            })}
          </div>

          {/* SVG Animated Flow Indicator */}
          <div className="mt-8 pt-4 border-t border-line/60 flex items-center justify-between text-xs code-font text-fog">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-ink animate-ping" />
              <span className="text-graphite">Status: Active Async Execution Loop</span>
            </div>
            <span>FastAPI Server Target: port 8001</span>
          </div>

        </div>

      </div>
    </section>
  );
}
