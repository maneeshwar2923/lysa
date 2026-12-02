"use client";

import React from "react";
import GlassCard from "./GlassCard";
import { Mail, Github, ExternalLink } from "lucide-react";

export default function GlassCardProfileExample() {
  return (
    <div className="relative min-h-[500px] w-full flex items-center justify-center p-8 bg-gradient-to-br from-slate-200 via-gray-300 to-slate-400">
      {/* Background graphic elements behind glass to show distortion & blur */}
      <div className="absolute top-1/4 left-1/3 w-64 h-64 rounded-full bg-blue-400/40 blur-2xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 w-72 h-72 rounded-full bg-purple-400/30 blur-3xl pointer-events-none" />

      {/* GlassCard container wrapping profile content */}
      <GlassCard
        blur={2}
        distortion={40}
        borderColor="#ffffff"
        borderRadius={30}
        backgroundColor="#000000ff"
        backgroundOpacity={0.1}
        outerLightBlur={300}
        outerLightOpacity={0.35}
        onHoverScale={1.02}
        className="w-full max-w-sm p-8"
      >
        <div className="profile-card text-center space-y-5">
          {/* Profile Avatar */}
          <div className="relative w-24 h-24 mx-auto rounded-full overflow-hidden border-2 border-white/60 shadow-lg">
            <img
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop"
              alt="Elena Rostova"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Name & Role */}
          <div>
            <h3 className="text-2xl font-bold text-gray-900 tracking-tight">Elena Rostova</h3>
            <p className="text-sm font-medium text-gray-600 mt-1">Lead AI Security Researcher</p>
          </div>

          {/* Bio Description */}
          <p className="text-xs text-gray-700 leading-relaxed max-w-xs mx-auto">
            Architecting defensive neural models & automated CWE vulnerability verification frameworks at Lysa Labs.
          </p>

          {/* Action Buttons */}
          <div className="flex items-center justify-center gap-3 pt-2">
            <button className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800 transition-colors shadow-md">
              <Mail className="w-3.5 h-3.5" />
              <span>Contact</span>
            </button>
            <button className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/80 border border-white/60 text-gray-800 text-xs font-semibold hover:bg-white transition-colors shadow-sm">
              <Github className="w-3.5 h-3.5" />
              <span>GitHub</span>
            </button>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
