"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

interface CodeBlockProps {
  code: string;
  generationTimeMs?: number;
  tokensGenerated?: number;
}

export default function CodeBlock({
  code,
  generationTimeMs = 480,
  tokensGenerated = 82,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Basic monochrome syntax styling parser
  const renderHighlightedCode = (rawCode: string) => {
    const lines = rawCode.split("\n");
    return lines.map((line, lIdx) => {
      // Comment line
      if (line.trim().startsWith("#")) {
        return (
          <div key={lIdx} className="text-fog italic">
            {line}
          </div>
        );
      }

      // Format Python keywords
      const parts = line.split(/(\bdef\b|\bimport\b|\bfrom\b|\breturn\b|\bif\b|\belse\b|\belif\b|\bwith\b|\bas\b|\btry\b|\bexcept\b|\braise\b|\bclass\b|\bNone\b|\bTrue\b|\bFalse\b|\bstr\b|\bint font-bold\b)/g);

      return (
        <div key={lIdx} className="whitespace-pre">
          {parts.map((part, pIdx) => {
            if (["def", "import", "from", "return", "if", "else", "elif", "with", "as", "try", "except", "raise", "class"].includes(part)) {
              return <span key={pIdx} className="font-semibold text-ink">{part}</span>;
            }
            if (["None", "True", "False"].includes(part)) {
              return <span key={pIdx} className="font-medium text-graphite">{part}</span>;
            }
            if (part.startsWith('"') || part.startsWith("'")) {
              return <span key={pIdx} className="text-graphite">{part}</span>;
            }
            return <span key={pIdx} className="text-ink">{part}</span>;
          })}
        </div>
      );
    });
  };

  return (
    <div className="rounded-md border border-line bg-mist/60 overflow-hidden code-font my-4 shadow-subtle">
      {/* Hairline Caption Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-paper/80 border-b border-line text-xs text-graphite">
        <span className="font-semibold text-ink text-[11px] tracking-wide uppercase">
          python
        </span>

        <div className="flex items-center gap-4">
          <span className="text-[11px] text-fog">
            {(generationTimeMs / 1000).toFixed(1)}s · {tokensGenerated}tok
          </span>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] text-graphite hover:text-ink hover:bg-mist transition-colors border border-transparent hover:border-line"
            title="Copy code to clipboard"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-ink" />
                <span className="text-ink font-medium">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code Text Block */}
      <div className="p-4 text-xs leading-relaxed overflow-x-auto text-ink">
        {renderHighlightedCode(code)}
      </div>
    </div>
  );
}
