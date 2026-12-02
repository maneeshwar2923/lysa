"use client";

import { useEffect, useRef, useState } from "react";

interface AsciiSnakeProps {
  enabled?: boolean;
}

export default function AsciiSnake({ enabled = true }: AsciiSnakeProps) {
  const [snakeText, setSnakeText] = useState("▶■■■■");
  const [position, setPosition] = useState({ x: 16, y: 16, angle: 0 });
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    // Check prefers-reduced-motion
    if (typeof window !== "undefined") {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      setIsReducedMotion(mediaQuery.matches);

      const handleChange = (e: MediaQueryListEvent) => setIsReducedMotion(e.matches);
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
  }, []);

  useEffect(() => {
    if (!enabled || isReducedMotion) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    let progress = 0;
    const speed = 0.0003; // Smooth crawl speed
    let foodEaten = 0;

    const updatePosition = () => {
      progress = (progress + speed) % 1;
      const margin = 20;
      const w = window.innerWidth - margin * 2;
      const h = window.innerHeight - margin * 2;
      const perimeter = 2 * (w + h);
      const currentDist = progress * perimeter;

      let x = margin;
      let y = margin;
      let angle = 0;

      if (currentDist <= w) {
        // Top edge: moving Right
        x = margin + currentDist;
        y = margin;
        angle = 0;
      } else if (currentDist <= w + h) {
        // Right edge: moving Down
        x = margin + w;
        y = margin + (currentDist - w);
        angle = 90;
      } else if (currentDist <= 2 * w + h) {
        // Bottom edge: moving Left
        x = margin + w - (currentDist - (w + h));
        y = margin + h;
        angle = 180;
      } else {
        // Left edge: moving Up
        x = margin;
        y = margin + h - (currentDist - (2 * w + h));
        angle = 270;
      }

      setPosition({ x, y, angle });

      // Ambient Nokia growth logic: snake eats dots occasionally
      const cycle = Math.floor(progress * 20);
      if (cycle !== foodEaten) {
        foodEaten = cycle;
        const segmentCount = 4 + (cycle % 4);
        const segments = "▶" + "■".repeat(segmentCount);
        setSnakeText(segments);
      }

      animFrameRef.current = requestAnimationFrame(updatePosition);
    };

    animFrameRef.current = requestAnimationFrame(updatePosition);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [enabled, isReducedMotion]);

  if (!enabled || isReducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: `translate(-50%, -50%) rotate(${position.angle}deg)`,
        transition: "transform 0.1s linear",
        fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
        color: "var(--ink)",
        pointerEvents: "none",
        zIndex: 40,
        letterSpacing: "-2px",
        fontSize: "12px",
        fontWeight: 600,
        opacity: 0.7,
        userSelect: "none",
      }}
      className="hidden sm:block"
    >
      {snakeText}
    </div>
  );
}
