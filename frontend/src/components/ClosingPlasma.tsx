"use client";

import React, { useEffect, useRef } from "react";

export interface ClosingPlasmaProps {
  /** Speed of plasma flow animation (default: 0.3) */
  speed?: number;
  /** Turbulence frequency multiplier (default: 1.0) */
  turbulence?: number;
  /** Strength of mouse warp interaction (default: 0.15) */
  mouseInfluence?: number;
  /** Procedural grain intensity (default: 0.05) */
  grain?: number;
  /** Sparkle specks density/brightness (default: 0.1) */
  sparkle?: number;
  /** Vignette falloff intensity at edges (default: 0.4) */
  vignette?: number;
  /** Overall plasma opacity (default: 1.0) */
  opacity?: number;
  /** Enable/disable mouse pointer response (default: true) */
  interactive?: boolean;
  /** Base background light tone hex string (default: "#f0f0f0") */
  colorA?: string;
  /** Mid tone grey hex string (default: "#94a3b8") */
  colorB?: string;
  /** Accent dark charcoal hex string (default: "#1e293b") */
  colorC?: string;
  /** Additional CSS class names */
  className?: string;
  /** Inline CSS styles */
  style?: React.CSSProperties;
  /** Foreground content rendered above the plasma layer */
  children?: React.ReactNode;
}

function hexToVec3(hex: string): [number, number, number] {
  let clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const num = parseInt(clean, 16);
  if (isNaN(num)) return [0.9, 0.9, 0.9];
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
  ];
}

const VERTEX_SHADER_SOURCE = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SOURCE = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform float u_speed;
  uniform float u_turbulence;
  uniform float u_mouse_influence;
  uniform float u_grain;
  uniform float u_sparkle;
  uniform float u_vignette;
  uniform float u_opacity;
  uniform vec3 u_colorA;
  uniform vec3 u_colorB;
  uniform vec3 u_colorC;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy) );
    vec2 x0 = v -   i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 )) + i.x + vec3(0.0, i1.x, 1.0 ));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
    m = m*m;
    m = m*m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      value += amplitude * snoise(p * frequency);
      p = rot * p * 2.0;
      amplitude *= 0.5;
    }
    return value;
  }

  float rand(vec2 n) { 
    return fract(sin(dot(n, vec2(12.9898, 4.1414))) * 43758.5453);
  }

  void main() {
    vec2 st = gl_FragCoord.xy / u_resolution.xy;
    st.x *= u_resolution.x / u_resolution.y;

    // Slow, serene time evolution
    float t = u_time * 0.035 * u_speed;
    vec2 mouseNorm = u_mouse / u_resolution.xy;
    mouseNorm.x *= u_resolution.x / u_resolution.y;

    vec2 distVec = st - mouseNorm;
    float dist = length(distVec);
    vec2 mouseOffset = vec2(0.0);
    if (dist < 0.6) {
      mouseOffset = normalize(distVec + vec2(0.0001)) * (0.6 - dist) * 0.1 * u_mouse_influence;
    }

    vec2 p = (st + mouseOffset) * 2.0 * u_turbulence;

    vec2 q = vec2(0.0);
    q.x = fbm(p + vec2(0.0, t));
    q.y = fbm(p + vec2(5.2, 1.3 + t));

    vec2 r = vec2(0.0);
    r.x = fbm(p + 4.0 * q + vec2(1.7 - t * 0.5, 9.2 + t * 0.3));
    r.y = fbm(p + 4.0 * q + vec2(8.3 + t * 0.4, 2.8 - t * 0.2));

    float f = fbm(p + 4.0 * r);

    vec3 color = mix(u_colorA, u_colorB, clamp(f * f * 3.5, 0.0, 1.0));
    color = mix(color, u_colorC, clamp(length(q), 0.0, 1.0));
    color = mix(color, u_colorC, clamp(r.x, 0.0, 1.0));

    // Sparkle specks
    float sparkleNoise = rand(st * 120.0 + vec2(u_time * 0.04));
    if (sparkleNoise > (1.0 - u_sparkle * 0.012) && f > 0.35) {
      color += vec3(0.2);
    }

    // Procedural grain
    float grainVal = (rand(gl_FragCoord.xy + vec2(u_time * 0.01)) - 0.5) * u_grain;
    color += vec3(grainVal);

    // Vignette
    vec2 uvCenter = gl_FragCoord.xy / u_resolution.xy - 0.5;
    float vig = 1.0 - length(uvCenter) * u_vignette;
    color *= clamp(vig, 0.0, 1.0);

    gl_FragColor = vec4(color, u_opacity);
  }
`;

export default function ClosingPlasma({
  speed = 0.3,
  turbulence = 1.0,
  mouseInfluence = 0.15,
  grain = 0.05,
  sparkle = 0.1,
  vignette = 0.4,
  opacity = 1.0,
  interactive = true,
  colorA = "#f0f0f0",
  colorB = "#94a3b8",
  colorC = "#1e293b",
  className = "",
  style = {},
  children,
}: ClosingPlasmaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const mousePos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const targetMousePos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const gl = (canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (!gl) return;

    const createShader = (glCtx: WebGLRenderingContext, type: number, source: string) => {
      const shader = glCtx.createShader(type);
      if (!shader) return null;
      glCtx.shaderSource(shader, source);
      glCtx.compileShader(shader);
      if (!glCtx.getShaderParameter(shader, glCtx.COMPILE_STATUS)) {
        console.error(glCtx.getShaderInfoLog(shader));
        glCtx.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vertShader = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
    const fragShader = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
    if (!vertShader || !fragShader) return;

    const program = gl.createProgram();
    if (!program) return;

    gl.attachShader(program, vertShader);
    gl.attachShader(program, fragShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    // Quad geometry
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLocation = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLocation);
    gl.vertexAttribPointer(posLocation, 2, gl.FLOAT, false, 0, 0);

    // Uniform Locations
    const uResolution = gl.getUniformLocation(program, "u_resolution");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uMouse = gl.getUniformLocation(program, "u_mouse");
    const uSpeed = gl.getUniformLocation(program, "u_speed");
    const uTurbulence = gl.getUniformLocation(program, "u_turbulence");
    const uMouseInfluence = gl.getUniformLocation(program, "u_mouse_influence");
    const uGrain = gl.getUniformLocation(program, "u_grain");
    const uSparkle = gl.getUniformLocation(program, "u_sparkle");
    const uVignette = gl.getUniformLocation(program, "u_vignette");
    const uOpacity = gl.getUniformLocation(program, "u_opacity");
    const uColorA = gl.getUniformLocation(program, "u_colorA");
    const uColorB = gl.getUniformLocation(program, "u_colorB");
    const uColorC = gl.getUniformLocation(program, "u_colorC");

    let width = 0;
    let height = 0;

    const handleResize = () => {
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = Math.floor(rect.width);
      height = Math.floor(rect.height);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      gl.viewport(0, 0, canvas.width, canvas.height);

      if (mousePos.current.x === 0 && mousePos.current.y === 0) {
        mousePos.current = { x: canvas.width / 2, y: canvas.height / 2 };
        targetMousePos.current = { x: canvas.width / 2, y: canvas.height / 2 };
      }
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);
    handleResize();

    // Bound Mouse Move: Only update target position when pointer actively moves over container bounds
    const handleMouseMove = (e: MouseEvent) => {
      if (!interactive || !container) return;
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        targetMousePos.current = {
          x: x * dpr,
          y: (rect.height - y) * dpr,
        };
      }
    };

    const handleMouseLeave = () => {
      if (!interactive || !canvas) return;
      targetMousePos.current = { x: canvas.width / 2, y: canvas.height / 2 };
    };

    if (interactive) {
      window.addEventListener("mousemove", handleMouseMove);
      container.addEventListener("mouseleave", handleMouseLeave);
    }

    let animationFrameId: number;
    let startTime = performance.now();

    const render = (now: number) => {
      const elapsedTime = (now - startTime) / 1000;

      // Ultra-smooth lerp towards mouse position
      mousePos.current.x += (targetMousePos.current.x - mousePos.current.x) * 0.02;
      mousePos.current.y += (targetMousePos.current.y - mousePos.current.y) * 0.02;

      gl.useProgram(program);

      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsedTime);
      gl.uniform2f(uMouse, mousePos.current.x, mousePos.current.y);
      gl.uniform1f(uSpeed, speed);
      gl.uniform1f(uTurbulence, turbulence);
      gl.uniform1f(uMouseInfluence, interactive ? mouseInfluence : 0.0);
      gl.uniform1f(uGrain, grain);
      gl.uniform1f(uSparkle, sparkle);
      gl.uniform1f(uVignette, vignette);
      gl.uniform1f(uOpacity, opacity);

      const colA = hexToVec3(colorA);
      const colB = hexToVec3(colorB);
      const colC = hexToVec3(colorC);

      gl.uniform3f(uColorA, colA[0], colA[1], colA[2]);
      gl.uniform3f(uColorB, colB[0], colB[1], colB[2]);
      gl.uniform3f(uColorC, colC[0], colC[1], colC[2]);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (interactive) {
        window.removeEventListener("mousemove", handleMouseMove);
        container.removeEventListener("mouseleave", handleMouseLeave);
      }
      gl.deleteBuffer(buffer);
      gl.deleteShader(vertShader);
      gl.deleteShader(fragShader);
      gl.deleteProgram(program);
    };
  }, [
    speed,
    turbulence,
    mouseInfluence,
    grain,
    sparkle,
    vignette,
    opacity,
    interactive,
    colorA,
    colorB,
    colorC,
  ]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${className}`}
      style={style}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 block w-full h-full pointer-events-none"
      />
      {children && <div className="relative z-10">{children}</div>}
    </div>
  );
}
