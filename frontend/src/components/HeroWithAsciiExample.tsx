"use client";

import React from "react";
import AsciiBackground from "./AsciiBackground";

export default function HeroWithAsciiExample() {
  return (
    <section className="relative min-h-[600px] w-full flex items-center justify-center overflow-hidden bg-white text-gray-900 px-6 py-24">
      {/* ASCII Art Background Layer */}
      <AsciiBackground
        imageSrc="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1000&auto=format&fit=crop"
        fontSize={10}
        backgroundColor="#ffffff"
        colors={["#111111", "#333333", "#555555"]}
        contrast={1.25}
        brightness={0.02}
        enableDither={true}
        posterizeLevels={6}
      />

      {/* Hero Content Layered On Top */}
      <div className="relative z-10 max-w-3xl text-center space-y-6 bg-white/80 backdrop-blur-sm p-8 sm:p-12 rounded-2xl border border-gray-200/80 shadow-xl">
        <span className="inline-block text-xs font-mono font-semibold tracking-wider text-gray-500 uppercase">
          Static ASCII Background Demo
        </span>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-gray-900 leading-tight">
          Crafting Art from Pure Pixels
        </h1>

        <p className="text-lg sm:text-xl text-gray-600 font-normal leading-relaxed max-w-2xl mx-auto">
          Experience high-density canvas luminance sampling converted into static ASCII typography — sitting seamlessly behind hero elements.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <button className="w-full sm:w-auto px-8 py-3.5 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800 transition-colors shadow-md">
            Explore Documentation
          </button>
          <button className="w-full sm:w-auto px-8 py-3.5 rounded-lg bg-white border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors">
            View Source Code
          </button>
        </div>
      </div>
    </section>
  );
}
