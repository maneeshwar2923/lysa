"use client";

import { useEffect, useRef, useState } from "react";

interface BinarySnakeProps {
  enabled?: boolean;
}

interface GridPoint {
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  char1: string;
  char2: string;
}

interface FoodTarget {
  x: number;
  y: number;
  char: string;
  isTrap: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  char: string;
  size: number;
}

export default function BinarySnake({ enabled = true }: BinarySnakeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isReducedMotion, setIsReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      setIsReducedMotion(mediaQuery.matches);

      const handleChange = (e: MediaQueryListEvent) => setIsReducedMotion(e.matches);
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
  }, []);

  useEffect(() => {
    if (!enabled || isReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animFrameId: number;

    // Nokia Grid Settings
    const gridSize = 26;       // Cell size matching font metrics
    const stepInterval = 95;   // Tick speed in ms

    let maxCols = 0;
    let maxRows = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      maxCols = Math.max(10, Math.floor(canvas.width / gridSize));
      maxRows = Math.max(10, Math.floor(canvas.height / gridSize));
    };
    resize();
    window.addEventListener("resize", resize);

    // Snake State
    let snake: GridPoint[] = [];
    let dx = 1;
    let dy = 0;
    let targetLength = 7;
    let stepsInCurrentDir = 0;

    // Control State: Autopilot by default until user presses any key
    let userEngaged = false;
    let nextUserDx = 0;
    let nextUserDy = 0;

    // Food Target (Single Digit matching exact pixel size)
    let foodCount = 0;
    let food: FoodTarget = { x: 5, y: 5, char: "1", isTrap: false };

    // Explosion Particles
    let isExploding = false;
    let particles: Particle[] = [];
    let explosionStartTime = 0;

    const getRandomBit = () => (Math.random() > 0.5 ? "1" : "0");

    const spawnFood = () => {
      foodCount++;
      // 25% chance for food to turn into an explosive trap after initial 2 foods
      const isTrap = foodCount > 2 && Math.random() < 0.28;

      food = {
        x: Math.floor(Math.random() * (maxCols - 6)) + 3,
        y: Math.floor(Math.random() * (maxRows - 6)) + 3,
        char: getRandomBit(),
        isTrap,
      };
    };

    const initSnake = () => {
      snake = [];
      targetLength = 7;
      dx = 1;
      dy = 0;
      stepsInCurrentDir = 0;
      isExploding = false;
      particles = [];

      const startX = Math.floor(maxCols / 3);
      const startY = Math.floor(maxRows / 2);

      for (let i = 0; i < targetLength; i++) {
        snake.push({
          x: startX - i,
          y: startY,
          dirX: 1,
          dirY: 0,
          char1: getRandomBit(),
          char2: getRandomBit(),
        });
      }

      spawnFood();
    };

    initSnake();

    // Trigger Screen Explosion Effect
    const triggerExplosion = () => {
      isExploding = true;
      explosionStartTime = Date.now();
      particles = [];

      snake.forEach((seg) => {
        const count = 6;
        for (let k = 0; k < count; k++) {
          const speed = Math.random() * 10 + 3;
          const angle = Math.random() * Math.PI * 2;
          particles.push({
            x: seg.x * gridSize + gridSize / 2,
            y: seg.y * gridSize + gridSize / 2,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1.0,
            char: Math.random() < 0.2 ? "💥" : getRandomBit(),
            size: Math.floor(Math.random() * 6) + 16,
          });
        }
      });
    };

    // Auto-Pilot Steering (Only active if user hasn't engaged yet)
    const chooseAutoPilotDirection = () => {
      const head = snake[0];

      if (stepsInCurrentDir < 3) {
        const nextX = head.x + dx;
        const nextY = head.y + dy;
        if (nextX >= 2 && nextX < maxCols - 2 && nextY >= 2 && nextY < maxRows - 2) {
          return;
        }
      }

      const validMoves: Array<{ dx: number; dy: number }> = [];
      if (dx !== 1) validMoves.push({ dx: -1, dy: 0 });
      if (dx !== -1) validMoves.push({ dx: 1, dy: 0 });
      if (dy !== 1) validMoves.push({ dx: 0, dy: -1 });
      if (dy !== -1) validMoves.push({ dx: 0, dy: 1 });

      const safeMoves = validMoves.filter((m) => {
        const nx = head.x + m.dx;
        const ny = head.y + m.dy;
        return nx >= 2 && nx < maxCols - 2 && ny >= 2 && ny < maxRows - 2;
      });

      const candidates = safeMoves.length > 0 ? safeMoves : validMoves;

      candidates.sort((a, b) => {
        const distA = Math.hypot(head.x + a.dx - food.x, head.y + a.dy - food.y);
        const distB = Math.hypot(head.x + b.dx - food.x, head.y + b.dy - food.y);
        return distA - distB;
      });

      const chosen = candidates[0];
      if (chosen && (chosen.dx !== dx || chosen.dy !== dy)) {
        dx = chosen.dx;
        dy = chosen.dy;
        stepsInCurrentDir = 0;
      }
    };

    // Keyboard Controls: Permanently switches to 100% User Control
    const handleKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement)?.tagName;
      if (targetTag === "TEXTAREA" || targetTag === "INPUT") return;

      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
      }

      const key = e.key.toLowerCase();
      let inputDx = 0;
      let inputDy = 0;

      if ((key === "arrowup" || key === "w") && dy !== 1) { inputDx = 0; inputDy = -1; }
      if ((key === "arrowdown" || key === "s") && dy !== -1) { inputDx = 0; inputDy = 1; }
      if ((key === "arrowleft" || key === "a") && dx !== 1) { inputDx = -1; inputDy = 0; }
      if ((key === "arrowright" || key === "d") && dx !== -1) { inputDx = 1; inputDy = 0; }

      if (inputDx !== 0 || inputDy !== 0) {
        userEngaged = true; // Permanently engage full manual user control
        nextUserDx = inputDx;
        nextUserDy = inputDy;
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    let lastTickTime = 0;

    // Main Render & Physics Loop
    const loop = (timestamp: number) => {
      animFrameId = requestAnimationFrame(loop);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Render Explosion Particles
      if (isExploding) {
        let activeParticles = 0;
        particles.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.15;
          p.alpha -= 0.02;

          if (p.alpha > 0) {
            activeParticles++;
            ctx.save();
            ctx.fillStyle = p.char === "💥" ? `rgba(255, 51, 51, ${p.alpha})` : `rgba(10, 10, 10, ${p.alpha})`;
            ctx.font = `bold ${p.size}px 'JetBrains Mono', monospace`;
            ctx.fillText(p.char, p.x, p.y);
            ctx.restore();
          }
        });

        if (activeParticles === 0 || Date.now() - explosionStartTime > 1500) {
          initSnake();
        }
        return;
      }

      // Discrete Grid Step Execution
      if (timestamp - lastTickTime >= stepInterval) {
        lastTickTime = timestamp;

        if (userEngaged) {
          // 100% User Control Mode
          if ((nextUserDx !== 0 || nextUserDy !== 0) && (nextUserDx !== -dx || nextUserDy !== -dy)) {
            dx = nextUserDx;
            dy = nextUserDy;
            nextUserDx = 0;
            nextUserDy = 0;
          }
        } else {
          // Autopilot Mode until user engages
          chooseAutoPilotDirection();
        }

        stepsInCurrentDir++;

        let newHeadX = snake[0].x + dx;
        let newHeadY = snake[0].y + dy;

        // Grid boundary wrap fallback
        if (newHeadX < 0) newHeadX = maxCols - 1;
        if (newHeadX >= maxCols) newHeadX = 0;
        if (newHeadY < 0) newHeadY = maxRows - 1;
        if (newHeadY >= maxRows) newHeadY = 0;

        // Self-collision check -> Reset
        for (let i = 0; i < snake.length; i++) {
          if (newHeadX === snake[i].x && newHeadY === snake[i].y) {
            initSnake();
            return;
          }
        }

        // Food Target Collision
        if (newHeadX === food.x && newHeadY === food.y) {
          if (food.isTrap) {
            // Trap food turns into explosion!
            triggerExplosion();
            return;
          } else {
            // Normal food -> Grow snake!
            targetLength += 2;
            spawnFood();
          }
        }

        // Advance snake
        snake.unshift({
          x: newHeadX,
          y: newHeadY,
          dirX: dx,
          dirY: dy,
          char1: getRandomBit(),
          char2: getRandomBit(),
        });

        while (snake.length > targetLength) {
          snake.pop();
        }
      }

      // Render Single-Digit Food Target (Matching Snake Cell Font Size & Center Alignment)
      const foodCx = food.x * gridSize + gridSize / 2;
      const foodCy = food.y * gridSize + gridSize / 2;

      ctx.save();
      ctx.font = "bold 18px 'JetBrains Mono', monospace";
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.fillStyle = food.isTrap ? "#D32F2F" : "#E53935"; // Vibrant Red
      ctx.shadowColor = "#E53935";
      ctx.shadowBlur = 10;
      ctx.fillText(food.char, foodCx, foodCy);
      ctx.restore();

      // Render Double-Line Binary Snake Body (Tightly Aligned Double Digits)
      ctx.font = "bold 18px 'JetBrains Mono', monospace";
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";

      for (let i = 0; i < snake.length; i++) {
        const seg = snake[i];
        const isHead = i === 0;

        const cx = seg.x * gridSize + gridSize / 2;
        const cy = seg.y * gridSize + gridSize / 2;

        ctx.save();
        ctx.translate(cx, cy);

        // Align characters 90° relative to direction vector
        const angle = Math.atan2(seg.dirY, seg.dirX);
        ctx.rotate(angle);

        const opacity = isHead ? 1.0 : Math.max(0.35, 1 - i / (snake.length + 4));
        ctx.fillStyle = isHead ? "#0A0A0A" : `rgba(10, 10, 10, ${opacity})`;

        if (isHead) {
          ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
          ctx.shadowBlur = 6;
        }

        // Tightly render side-by-side binary bits ('0' next to '1')
        ctx.fillText(seg.char1, -5, 0);
        ctx.fillText(seg.char2, 5, 0);

        ctx.restore();
      }
    };

    animFrameId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", handleKeyDown);
      cancelAnimationFrame(animFrameId);
    };
  }, [enabled, isReducedMotion]);

  if (!enabled || isReducedMotion) return null;

  return (
    <canvas
      id="binary-snake"
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 9999,
        pointerEvents: "none",
      }}
    />
  );
}
