"use client";

import { Check } from "lucide-react";

interface SecurityNotesListProps {
  notes: string[];
}

export default function SecurityNotesList({ notes }: SecurityNotesListProps) {
  if (!notes || notes.length === 0) return null;

  return (
    <div className="my-4 p-4 rounded-md bg-paper border border-line">
      <div className="text-xs font-semibold text-ink uppercase tracking-wider mb-3 code-font flex items-center gap-2">
        <span>Security Analysis Notes</span>
        <span className="text-[10px] text-fog font-normal">({notes.length} CWE Checks Verified)</span>
      </div>

      <ul className="space-y-2.5">
        {notes.map((note, idx) => {
          // Extract CWE tag if present
          const cweMatch = note.match(/(CWE-\d+)/i);
          const cweTag = cweMatch ? cweMatch[0] : null;
          const noteText = cweTag ? note.replace(cweTag, "").replace(/^[—\s:-]+/, "") : note;

          return (
            <li key={idx} className="flex items-start gap-2.5 text-xs text-graphite leading-relaxed">
              <span className="mt-0.5 p-0.5 rounded bg-ink text-paper flex-shrink-0">
                <Check className="w-3 h-3 stroke-[3]" />
              </span>

              <div className="flex-1">
                {cweTag && (
                  <span className="code-font font-semibold text-ink mr-2 px-1.5 py-0.5 rounded bg-mist border border-line text-[11px]">
                    {cweTag}
                  </span>
                )}
                <span className="text-ink">{noteText}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
