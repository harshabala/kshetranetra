"use client";

import { useState } from "react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  messages: ChatMessage[];
  onSend: (message: string) => void;
  disabled?: boolean;
}

export default function ChatPanel({ messages, onSend, disabled }: Props) {
  const [input, setInput] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !disabled) {
      onSend(input.trim());
      setInput("");
    }
  };

  return (
    <div className="flex flex-col h-full border-l border-kn-card">
      <div className="p-3 border-b border-kn-card flex justify-between items-center">
        <span className="text-kn-friendly font-mono text-[10px] tracking-[2px]">AI ASSISTANT</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((msg, i) => (
          <div key={i} className={`max-w-[90%] rounded-lg px-3 py-2 text-xs ${
            msg.role === "user"
              ? "bg-kn-info/10 border border-kn-info/20 ml-auto"
              : "bg-kn-friendly/5 border border-kn-friendly/10"
          }`}>
            <p className="text-gray-300 leading-relaxed">{msg.content}</p>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="p-3 border-t border-kn-card">
        <div className="flex items-center gap-2 bg-white/[0.03] border border-gray-800 rounded-md px-3 py-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question or change the scenario..."
            className="flex-1 bg-transparent text-gray-300 placeholder-gray-600 outline-none text-xs"
            disabled={disabled}
          />
          <kbd className="text-gray-700 font-mono text-[9px]">&#x23CE;</kbd>
        </div>
      </form>
    </div>
  );
}
