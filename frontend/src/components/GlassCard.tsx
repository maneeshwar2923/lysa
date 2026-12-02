"use client";

import React, { useId, useState } from "react";

export interface GlassCardProps {
  /** Backdrop blur strength in pixels (default: 2) */
  blur?: number;
  /** Refractive displacement distortion strength (default: 40) */
  distortion?: number;
  /** Hover shape/warp response factor (default: 0) */
  flexibility?: number;
  /** Border color hex string (default: "#ffffff") */
  borderColor?: string;
  /** Border width in pixels (default: 1) */
  borderSize?: number;
  /** Corner border radius in pixels (default: 30) */
  borderRadius?: number;
  /** Border alpha opacity from 0 to 1 (default: 0.4) */
  borderOpacity?: number;
  /** Glass tint background color hex (default: "#000000ff") */
  backgroundColor?: string;
  /** Glass background opacity multiplier from 0 to 1 (default: 0.1) */
  backgroundOpacity?: number;
  /** Inner edge highlight glow color hex (default: "#ffffff") */
  innerLightColor?: string;
  /** Inner light spread radius in pixels (default: 0) */
  innerLightSpread?: number;
  /** Inner light blur radius in pixels (default: 10) */
  innerLightBlur?: number;
  /** Inner light alpha opacity from 0 to 1 (default: 0.2) */
  innerLightOpacity?: number;
  /** Outer ambient halo color hex (default: "#ffffff") */
  outerLightColor?: string;
  /** Outer halo spread radius in pixels (default: 0) */
  outerLightSpread?: number;
  /** Outer halo blur radius in pixels (default: 300) */
  outerLightBlur?: number;
  /** Outer halo alpha opacity from 0 to 1 (default: 0.35) */
  outerLightOpacity?: number;
  /** Default text/icon color for content inside card (default: "#111111") */
  color?: string;
  /** Chromatic aberration RGB offset at edges (default: 0) */
  chromaticAberration?: number;
  /** Scale factor applied on hover (default: 1) */
  onHoverScale?: number;
  /** Backdrop saturation percentage (default: 100) */
  saturation?: number;
  /** Backdrop brightness percentage (default: 100) */
  brightness?: number;
  /** Additional CSS class names */
  className?: string;
  /** Inline CSS styles */
  style?: React.CSSProperties;
  /** Children content wrapped by the glass card */
  children?: React.ReactNode;
}

function hexToRgba(hex: string, opacity: number = 1): string {
  let clean = hex.replace("#", "").trim();
  let a = opacity;

  if (clean.length === 8) {
    const alphaHex = clean.substring(6, 8);
    a = (parseInt(alphaHex, 16) / 255) * opacity;
    clean = clean.substring(0, 6);
  } else if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }

  const num = parseInt(clean, 16);
  if (isNaN(num)) return `rgba(255, 255, 255, ${opacity})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/**
 * GlassCard Component
 * Reusable glassmorphism container with configurable blur, distortion, glow, border, and chromatic aberration effects.
 */
export default function GlassCard({
  blur = 2,
  distortion = 40,
  flexibility = 0,
  borderColor = "#ffffff",
  borderSize = 1,
  borderRadius = 30,
  borderOpacity = 0.4,
  backgroundColor = "#000000ff",
  backgroundOpacity = 0.1,
  innerLightColor = "#ffffff",
  innerLightSpread = 0,
  innerLightBlur = 10,
  innerLightOpacity = 0.2,
  outerLightColor = "#ffffff",
  outerLightSpread = 0,
  outerLightBlur = 300,
  outerLightOpacity = 0.35,
  color = "#111111",
  chromaticAberration = 0,
  onHoverScale = 1,
  saturation = 100,
  brightness = 100,
  className = "",
  style = {},
  children,
}: GlassCardProps) {
  const rawId = useId();
  const filterId = `glass-distortion-${rawId.replace(/:/g, "")}`;
  const [isHovered, setIsHovered] = useState(false);

  const bgRgba = hexToRgba(backgroundColor, backgroundOpacity);
  const borderRgba = hexToRgba(borderColor, borderOpacity);
  const innerLightRgba = hexToRgba(innerLightColor, innerLightOpacity);
  const outerLightRgba = hexToRgba(outerLightColor, outerLightOpacity);

  // SVG Distortion displacement strength & frequency adjustment on hover if flexibility > 0
  const activeDistortion = isHovered ? distortion + flexibility * 10 : distortion;
  const activeFrequency = 0.015 + flexibility * 0.005;

  const outerGlow = `0 0 ${outerLightBlur}px ${outerLightSpread}px ${outerLightRgba}`;
  const innerGlow = `inset 0 0 ${innerLightBlur}px ${innerLightSpread}px ${innerLightRgba}`;

  const chromaticShadow =
    chromaticAberration > 0
      ? `${chromaticAberration}px 0 rgba(255, 0, 0, 0.4), -${chromaticAberration}px 0 rgba(0, 0, 255, 0.4)`
      : undefined;

  return (
    <>
      {/* Inline SVG Filter for Refractive Glass Surface Distortion */}
      <svg className="absolute w-0 h-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <defs>
          <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency={activeFrequency}
              numOctaves="2"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={activeDistortion}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Glass Panel Container */}
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`relative overflow-hidden transition-all duration-300 ease-out ${className}`}
        style={{
          borderRadius: `${borderRadius}px`,
          border: `${borderSize}px solid ${borderRgba}`,
          backgroundColor: bgRgba,
          backdropFilter: `blur(${blur}px) saturate(${saturation}%) brightness(${brightness}%) url(#${filterId})`,
          WebkitBackdropFilter: `blur(${blur}px) saturate(${saturation}%) brightness(${brightness}%)`,
          boxShadow: `${outerGlow}, ${innerGlow}`,
          color: color,
          textShadow: chromaticShadow,
          transform: isHovered && onHoverScale !== 1 ? `scale(${onHoverScale})` : "scale(1)",
          ...style,
        }}
      >
        {children}
      </div>
    </>
  );
}
