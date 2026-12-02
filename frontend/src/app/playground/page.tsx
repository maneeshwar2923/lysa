"use client";

import { useState } from "react";
import ChatThread, { MessageItem } from "@/components/ChatThread";
import PromptInput from "@/components/PromptInput";
import { generateCode } from "@/lib/api";
import { Terminal } from "lucide-react";

export default function PlaygroundPage() {
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleSendPrompt = async (promptText: string) => {
    const userMsgId = `user-${Date.now()}`;
    const modelMsgId = `model-${Date.now()}`;

    // Add user message to conversation thread
    const newMessages: MessageItem[] = [
      ...messages,
      {
        id: userMsgId,
        role: "user",
        content: promptText,
      },
    ];

    setMessages(newMessages);
    setIsLoading(true);

    try {
      const response = await generateCode({ prompt: promptText });
      
      setMessages([
        ...newMessages,
        {
          id: modelMsgId,
          role: "model",
          content: promptText,
          data: response,
        },
      ]);
    } catch (err: any) {
      setMessages([
        ...newMessages,
        {
          id: modelMsgId,
          role: "model",
          content: promptText,
          error: err?.message || "Failed to reach model API",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const isInitialState = messages.length === 0;

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-paper text-ink flex flex-col justify-between relative">
      {isInitialState ? (
        /* INITIAL CENTERED STATE (0 Messages - ChatGPT/Claude style) */
        <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-12 max-w-3xl mx-auto w-full text-center space-y-8 animate-fade-in my-auto">
          
          {/* Header & Logo */}
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-black text-white flex items-center justify-center mx-auto shadow-md">
              <Terminal className="w-6 h-6" />
            </div>
            <h1 className="lysa-wordmark text-4xl sm:text-5xl font-normal text-ink">
              ly-sa playground
            </h1>
            <p className="text-sm text-graphite max-w-md mx-auto leading-relaxed">
              Generate secure Python code with automatic CWE vulnerability analysis and pedagogical reasoning.
            </p>
            <div className="pt-1">
              <span className="text-[11px] code-font text-fog border border-line px-3 py-1 rounded-full bg-mist/50">
                Model: ly-sa m1 (134.5M) · Port 8001
              </span>
            </div>
          </div>

          {/* Centered Prompt Form with Chips */}
          <div className="w-full">
            <PromptInput onSend={handleSendPrompt} isLoading={isLoading} centered={true} />
          </div>

        </div>
      ) : (
        /* ACTIVE CONVERSATION THREAD + STICKY BOTTOM INPUT STATE (1+ Messages) */
        <>
          <ChatThread messages={messages} isLoading={isLoading} />
          <PromptInput onSend={handleSendPrompt} isLoading={isLoading} centered={false} />
        </>
      )}
    </div>
  );
}
