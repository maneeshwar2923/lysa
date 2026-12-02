"use client";

import React from "react";
import ClosingPlasma from "./ClosingPlasma";
import { ArrowRight } from "lucide-react";

export default function ClosingPlasmaFooterExample() {
  return (
    <footer className="w-full relative">
      <ClosingPlasma
        speed={1.2}
        turbulence={1.0}
        mouseInfluence={0.6}
        grain={0.06}
        sparkle={0.12}
        vignette={0.6}
        colorA="#f3f4f6"
        colorB="#9ca3af"
        colorC="#111827"
        className="w-full py-20 px-6"
      >
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <span className="inline-block px-3 py-1 rounded-full bg-black/5 backdrop-blur-md border border-black/10 text-xs code-font font-semibold text-gray-800 uppercase tracking-widest">
            Closing Plasma Field
          </span>

          <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-gray-900 leading-tight">
            Ready to deploy security-aware code?
          </h2>

          <p className="text-lg text-gray-700 max-w-xl mx-auto font-normal leading-relaxed">
            Experience real-time interactive domain warping and procedural noise running entirely in a custom WebGL fragment shader.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gray-900 text-white font-medium hover:bg-gray-800 transition-all shadow-xl flex items-center justify-center gap-2 group">
              <span>Get Started Now</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </ClosingPlasma>
    </footer>
  );
}
