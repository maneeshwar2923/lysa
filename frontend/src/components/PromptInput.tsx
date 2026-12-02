"use client";

import { useState, useRef, useEffect } from "react";
import { ArrowUp, Sparkles, CornerDownLeft } from "lucide-react";

interface PromptInputProps {
  onSend: (prompt: string) => void;
  isLoading: boolean;
  centered?: boolean;
}

const EXAMPLE_CHIPS = [
  "write a secure login function with bcrypt",
  "create password hash utility with CSPRNG salt",
  "validate JWT access token with expiration",
  "sanitize user string input against XSS",
];

export default function PromptInput({ onSend, isLoading, centered = false }: PromptInputProps) {
  const [prompt, setPrompt] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [prompt]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim() || isLoading) return;
    onSend(prompt.trim());
    setPrompt("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleChipClick = (chip: string) => {
    setPrompt(chip);
    if (textareaRef.current) textareaRef.current.focus();
  };

  if (centered) {
    return (
      <div className="w-full max-w-2xl mx-auto space-y-5">
        {/* Main Centered Textarea Card */}
        <div className="bg-paper border border-line rounded-2xl p-4 shadow-lg hover:border-black/30 transition-all text-left">
          <form onSubmit={handleSubmit} className="relative flex flex-col gap-3">
            <textarea
              ref={textareaRef}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Describe the Python function you need... (e.g. write a secure login function)"
              rows={3}
              disabled={isLoading}
              className="w-full text-sm text-ink bg-transparent focus:outline-none placeholder:text-fog resize-none min-h-[90px]"
            />

            <div className="flex items-center justify-between pt-2 border-t border-line/50">
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] code-font text-fog">
                <span>⌘</span>
                <CornerDownLeft className="w-3 h-3" />
                <span className="ml-1">to submit</span>
              </span>

              <button
                type="submit"
                disabled={!prompt.trim() || isLoading}
                className={`px-5 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
                  prompt.trim() && !isLoading
                    ? "bg-black text-white hover:bg-gray-800 shadow-md"
                    : "bg-mist text-fog cursor-not-allowed border border-line"
                }`}
              >
                <span>Generate</span>
                {isLoading ? (
                  <span className="code-font text-xs animate-pulse-cursor font-bold">▮</span>
                ) : (
                  <ArrowUp className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Centered Example Chips */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <div className="flex items-center gap-1 text-[11px] code-font text-fog pr-1">
            <Sparkles className="w-3 h-3 text-graphite" />
            <span>examples:</span>
          </div>
          {EXAMPLE_CHIPS.map((chip, idx) => (
            <button
              key={idx}
              onClick={() => handleChipClick(chip)}
              disabled={isLoading}
              className="text-xs text-graphite hover:text-ink bg-white/90 hover:bg-white px-3 py-1.5 rounded-full border border-line/80 transition-all shadow-subtle code-font"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="sticky bottom-0 z-40 bg-paper/95 backdrop-blur-md border-t border-line pt-4 pb-6 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">
        {/* Quick Start Prompt Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 scrollbar-none mb-1">
          <div className="flex items-center gap-1 text-[11px] code-font text-fog pr-1 flex-shrink-0">
            <Sparkles className="w-3 h-3 text-graphite" />
            <span>examples:</span>
          </div>
          {EXAMPLE_CHIPS.map((chip, idx) => (
            <button
              key={idx}
              onClick={() => handleChipClick(chip)}
              disabled={isLoading}
              className="text-xs text-graphite hover:text-ink bg-mist/60 hover:bg-mist px-2.5 py-1 rounded-full border border-line/80 transition-colors whitespace-nowrap flex-shrink-0 code-font"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input Box Form */}
        <form onSubmit={handleSubmit} className="relative flex items-center">
          <textarea
            ref={textareaRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe the Python function you need... (e.g. write a secure login function)"
            rows={1}
            disabled={isLoading}
            className="w-full pl-4 pr-24 py-3 text-sm text-ink bg-mist/40 border border-line rounded-lg focus:outline-none focus:border-ink focus:ring-1 focus:ring-ink placeholder:text-fog resize-none transition-all"
          />

          <div className="absolute right-3 flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-0.5 text-[10px] code-font text-fog">
              <span>⌘</span>
              <CornerDownLeft className="w-2.5 h-2.5" />
            </span>

            <button
              type="submit"
              disabled={!prompt.trim() || isLoading}
              className={`p-2 rounded-md transition-all flex items-center justify-center ${
                prompt.trim() && !isLoading
                  ? "bg-black text-white hover:bg-gray-800 shadow-sm"
                  : "bg-mist text-fog cursor-not-allowed border border-line"
              }`}
            >
              {isLoading ? (
                <span className="code-font text-xs animate-pulse-cursor font-bold px-1">▮</span>
              ) : (
                <ArrowUp className="w-4 h-4" />
              )}
            </button>
          </div>
        </form>

        <p className="text-[10px] code-font text-fog text-center mt-2">
          ly-sa m1 generates Python code + CWE security notes + plain-English explanation.
        </p>
      </div>
    </div>
  );
}
