"use client";

import { useState } from "react";
import CodeBlock from "./CodeBlock";
import SecurityNotesList from "./SecurityNotesList";
import { GenerateResponse, sendFeedback } from "@/lib/api";
import { ThumbsUp, ThumbsDown, Check } from "lucide-react";

export interface MessageItem {
  id: string;
  role: "user" | "model";
  content?: string;
  data?: GenerateResponse;
  error?: string;
}

interface ChatThreadProps {
  messages: MessageItem[];
  isLoading: boolean;
}

export default function ChatThread({ messages, isLoading }: ChatThreadProps) {
  const [feedbackGiven, setFeedbackGiven] = useState<Record<string, number>>({});

  const handleFeedback = async (msgId: string, prompt: string, code: string, rating: number) => {
    setFeedbackGiven((prev) => ({ ...prev, [msgId]: rating }));
    await sendFeedback({
      prompt,
      generated_code: code,
      rating,
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 pb-32 space-y-10 w-full">
      
      {/* Messages List */}
      {messages.map((msg) => (
        <div key={msg.id} className="space-y-4">
          
          {/* USER TURN */}
          {msg.role === "user" && (
            <div className="flex justify-end">
              <div className="max-w-xl bg-mist/60 border border-line px-4 py-2.5 rounded-lg text-sm text-ink flex items-start gap-2 shadow-subtle">
                <span className="code-font text-fog font-bold select-none">&gt;</span>
                <span className="font-normal">{msg.content}</span>
              </div>
            </div>
          )}

          {/* MODEL TURN */}
          {msg.role === "model" && (
            <div className="w-full text-left space-y-4">
              
              {/* Header Label */}
              <div className="flex items-center gap-2 text-xs code-font text-fog border-b border-line/40 pb-2">
                <span className="lysa-wordmark text-base text-ink">ly-sa</span>
                <span>model output</span>
              </div>

              {/* Error State */}
              {msg.error && (
                <div className="p-4 rounded-md border border-line bg-mist text-xs text-graphite code-font">
                  Something went wrong generating that — try again. ({msg.error})
                </div>
              )}

              {/* Generated Data */}
              {msg.data && (
                <div>
                  {/* Code Block */}
                  <CodeBlock
                    code={msg.data.code}
                    generationTimeMs={msg.data.generation_time_ms}
                    tokensGenerated={msg.data.tokens_generated}
                  />

                  {/* Security Notes */}
                  <SecurityNotesList notes={msg.data.security_notes} />

                  {/* Plain English Explanation */}
                  <div className="my-4 p-5 rounded-md bg-mist/30 border border-line/80">
                    <h4 className="text-xs font-semibold text-ink uppercase tracking-wider mb-2 code-font">
                      Code Explanation & Reasoning
                    </h4>
                    <p className="text-xs sm:text-sm text-graphite leading-relaxed">
                      {msg.data.explanation}
                    </p>
                  </div>

                  {/* Feedback Controls */}
                  <div className="flex items-center justify-between pt-2 text-xs text-fog code-font">
                    <span>Rate output quality:</span>
                    
                    <div className="flex items-center gap-2">
                      {feedbackGiven[msg.id] ? (
                        <span className="text-xs text-ink font-medium flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>Feedback saved</span>
                        </span>
                      ) : (
                        <>
                          <button
                            onClick={() => handleFeedback(msg.id, msg.content || "", msg.data?.code || "", 5)}
                            className="p-1.5 rounded border border-line hover:border-ink hover:text-ink transition-colors"
                            title="Helpful & secure"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleFeedback(msg.id, msg.content || "", msg.data?.code || "", 1)}
                            className="p-1.5 rounded border border-line hover:border-ink hover:text-ink transition-colors"
                            title="Unhelpful"
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                </div>
              )}

            </div>
          )}

        </div>
      ))}

      {/* ACTIVE LOADING STATE */}
      {isLoading && (
        <div className="w-full text-left space-y-3">
          <div className="flex items-center gap-2 text-xs code-font text-fog">
            <span className="lysa-wordmark text-base text-ink">ly-sa</span>
            <span className="animate-pulse">generating...</span>
          </div>

          <div className="p-4 rounded-md border border-line bg-mist/30 code-font text-xs text-graphite flex items-center gap-3">
            <span className="text-sm font-bold animate-pulse-cursor">▮</span>
            <span>Predicting Python tokens & evaluating CWE safety parameters...</span>
          </div>
        </div>
      )}

    </div>
  );
}
