"use client";

import React, { useEffect, useRef, useState } from "react";

export interface AsciiBackgroundProps {
  /** Required image source URL or data URI */
  imageSrc: string;
  /** Character font size in pixels (default: 10) */
  fontSize?: number;
  /** Monospace font family (default: monospace) */
  fontFamily?: string;
  /** Canvas background fill color (default: '#ffffff') */
  backgroundColor?: string;
  /** Array of hex colors for character gradient/shading (default: ['#000000', '#222222', '#444444']) */
  colors?: string[];
  /** Contrast multiplier (default: 1.2) */
  contrast?: number;
  /** Brightness adjustment offset from -1.0 to 1.0 (default: 0.0) */
  brightness?: number;
  /** Posterization level quantization (default: 0 = disabled) */
  posterizeLevels?: number;
  /** Enable 4x4 Bayer matrix ordered dithering (default: true) */
  enableDither?: boolean;
  /** Character density ramp string from darkest to lightest (default: "@%#*+=-:. ") */
  characterRamp?: string;
  /** Sizing fit mode: 'contain' or 'cover' (default: 'cover') */
  fit?: "contain" | "cover";
  /** Zoom multiplier for scaling up image subject (default: 1.0) */
  zoom?: number;
  /** Focal alignment X axis from 0.0 (left) to 1.0 (right) (default: 0.5) */
  focusX?: number;
  /** Focal alignment Y axis from 0.0 (top) to 1.0 (bottom) (default: 0.5) */
  focusY?: number;
  /** Additional CSS class names for the container element */
  className?: string;
  /** Inline CSS styles for the container element */
  style?: React.CSSProperties;
}

/** Converts hex color strings to RGB values */
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const num = parseInt(clean, 16);
  if (isNaN(num)) return { r: 0, g: 0, b: 0 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/** Maps a value (0 to 1) across a color palette array with smooth RGB interpolation */
function getCharacterColor(colors: string[], t: number): string {
  if (!colors || colors.length === 0) return "#000000";
  if (colors.length === 1) return colors[0];

  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (colors.length - 1);
  const index = Math.floor(scaled);
  const nextIndex = Math.min(index + 1, colors.length - 1);
  const remainder = scaled - index;

  const c1 = hexToRgb(colors[index]);
  const c2 = hexToRgb(colors[nextIndex]);

  const r = Math.round(c1.r + (c2.r - c1.r) * remainder);
  const g = Math.round(c1.g + (c2.g - c1.g) * remainder);
  const b = Math.round(c1.b + (c2.b - c1.b) * remainder);

  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * AsciiBackground Component
 * Renders a static ASCII-art representation of an image on a canvas as a background element.
 */
export default function AsciiBackground({
  imageSrc,
  fontSize = 10,
  fontFamily = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  backgroundColor = "#ffffff",
  colors = ["#000000", "#1e293b", "#334155"],
  contrast = 1.3,
  brightness = 0.0,
  posterizeLevels = 0,
  enableDither = true,
  characterRamp = "@%#*+=-:. ",
  fit = "cover",
  zoom = 1.0,
  focusX = 0.5,
  focusY = 0.5,
  className = "",
  style = {},
}: AsciiBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);

  // Observe container resize
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({ width, height });
      }
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Robust Image Loading (Handles local static assets & CORS fallbacks)
  useEffect(() => {
    if (!imageSrc) return;

    let isCurrent = true;
    const img = new Image();

    // Only set crossOrigin for external URLs to prevent CORS errors on local assets
    if (imageSrc.startsWith("http://") || imageSrc.startsWith("https://")) {
      img.crossOrigin = "anonymous";
    }

    img.onload = () => {
      if (isCurrent) {
        setLoadedImage(img);
      }
    };

    img.onerror = () => {
      if (img.crossOrigin) {
        const fallbackImg = new Image();
        fallbackImg.onload = () => {
          if (isCurrent) setLoadedImage(fallbackImg);
        };
        fallbackImg.src = imageSrc;
      }
    };

    img.src = imageSrc;

    return () => {
      isCurrent = false;
    };
  }, [imageSrc]);

  // Render static ASCII art to canvas when dimensions or options change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !loadedImage || dimensions.width <= 0 || dimensions.height <= 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const containerWidth = dimensions.width;
    const containerHeight = dimensions.height;

    // Set HDPI canvas resolution
    canvas.width = Math.floor(containerWidth * dpr);
    canvas.height = Math.floor(containerHeight * dpr);
    canvas.style.width = `${containerWidth}px`;
    canvas.style.height = `${containerHeight}px`;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Clear and draw solid background color
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, containerWidth, containerHeight);

    // Measure character dimensions
    ctx.font = `${fontSize}px ${fontFamily}`;
    ctx.textBaseline = "top";
    const charWidth = ctx.measureText("M").width || fontSize * 0.6;
    const charHeight = fontSize * 1.05;

    // Compute fit & zoom bounding box
    const imgWidth = loadedImage.naturalWidth || 1;
    const imgHeight = loadedImage.naturalHeight || 1;
    const imgAspect = imgWidth / imgHeight;
    const containerAspect = containerWidth / containerHeight;

    let renderWidth = containerWidth;
    let renderHeight = containerHeight;

    if (fit === "cover") {
      if (containerAspect > imgAspect) {
        renderWidth = containerWidth;
        renderHeight = containerWidth / imgAspect;
      } else {
        renderHeight = containerHeight;
        renderWidth = containerHeight * imgAspect;
      }
    } else {
      // contain
      if (containerAspect > imgAspect) {
        renderHeight = containerHeight;
        renderWidth = containerHeight * imgAspect;
      } else {
        renderWidth = containerWidth;
        renderHeight = containerWidth / imgAspect;
      }
    }

    // Apply zoom multiplier
    renderWidth *= zoom;
    renderHeight *= zoom;

    // Compute focal positioning offsets
    const targetX = (containerWidth - renderWidth) * focusX;
    const targetY = (containerHeight - renderHeight) * focusY;

    const cols = Math.floor(renderWidth / charWidth);
    const rows = Math.floor(renderHeight / charHeight);

    if (cols <= 0 || rows <= 0) {
      ctx.restore();
      return;
    }

    // Render downscaled image to offscreen canvas to sample luminance
    const offCanvas = document.createElement("canvas");
    offCanvas.width = cols;
    offCanvas.height = rows;
    const offCtx = offCanvas.getContext("2d", { willReadFrequently: true });
    if (!offCtx) {
      ctx.restore();
      return;
    }

    offCtx.drawImage(loadedImage, 0, 0, cols, rows);

    let imgData: Uint8ClampedArray;
    try {
      imgData = offCtx.getImageData(0, 0, cols, rows).data;
    } catch {
      ctx.restore();
      return;
    }

    const rampLen = characterRamp.length;

    // 4x4 Bayer ordered dithering matrix
    const bayerMatrix4x4 = [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5],
    ];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = targetX + c * charWidth;
        const y = targetY + r * charHeight;

        // Skip characters completely outside canvas viewport
        if (x + charWidth < 0 || x > containerWidth || y + charHeight < 0 || y > containerHeight) {
          continue;
        }

        const idx = (r * cols + c) * 4;
        const red = imgData[idx];
        const green = imgData[idx + 1];
        const blue = imgData[idx + 2];
        const alpha = imgData[idx + 3];

        // Standard relative luminance (0.0 = black, 1.0 = white)
        let lum = alpha < 128 ? 1.0 : (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255.0;

        // Apply contrast shift around midpoint 0.5
        if (contrast !== 1.0) {
          lum = (lum - 0.5) * contrast + 0.5;
        }

        // Apply brightness offset
        if (brightness !== 0) {
          lum += brightness;
        }

        lum = Math.max(0, Math.min(1, lum));

        // Apply ordered dithering
        if (enableDither) {
          const ditherThreshold = (bayerMatrix4x4[r % 4][c % 4] / 16.0 - 0.5) * 0.12;
          lum = Math.max(0, Math.min(1, lum + ditherThreshold));
        }

        // Apply posterization quantization
        if (posterizeLevels > 1) {
          lum = Math.floor(lum * posterizeLevels) / (posterizeLevels - 1);
          lum = Math.max(0, Math.min(1, lum));
        }

        // Character mapping
        const charIdx = Math.floor(lum * (rampLen - 1));
        const char = characterRamp[Math.max(0, Math.min(rampLen - 1, charIdx))];

        // Only draw non-space characters
        if (char && char !== " ") {
          const charColor = getCharacterColor(colors, 1 - lum);
          ctx.fillStyle = charColor;
          ctx.fillText(char, x, y);
        }
      }
    }

    ctx.restore();
  }, [
    loadedImage,
    dimensions,
    fontSize,
    fontFamily,
    backgroundColor,
    colors,
    contrast,
    brightness,
    posterizeLevels,
    enableDither,
    characterRamp,
    fit,
    zoom,
    focusX,
    focusY,
  ]);

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 w-full h-full overflow-hidden pointer-events-none ${className}`}
      style={style}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
