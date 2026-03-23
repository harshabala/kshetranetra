"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  forkScenarioId?: string | null;
}

interface Props {
  messages: ChatMessage[];
  onSend: (message: string) => void;
  disabled?: boolean;
}

export default function ChatPanel({ messages, onSend, disabled }: Props) {
  const [input, setInput] = useState("");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (input.trim() && !disabled) {
      onSend(input.trim());
      setInput("");
    }
  };

  return (
    <div className="hud-panel flex h-full flex-col border-l border-white/10 rounded-none">
      <div className="border-b border-white/10 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="hud-kicker text-kn-friendly">AI Analyst</p>
            <p className="mt-2 text-sm text-gray-500">Ask for rationale, escalation analysis, or fork conditions.</p>
          </div>
          <div className="rounded-full border border-kn-friendly/20 bg-kn-friendly/10 px-3 py-1 font-mono text-[10px] tracking-[0.22em] text-kn-friendly">
            READY
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length > 0 ? (
          messages.map((msg, i) => (
            <div
              key={i}
              className={`max-w-[94%] rounded-[22px] border px-4 py-3 text-xs ${
                msg.role === "user"
                  ? "ml-auto border-kn-info/20 bg-kn-info/10"
                  : "border-kn-friendly/10 bg-white/[0.03]"
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <span className={`font-mono text-[10px] tracking-[0.22em] ${
                  msg.role === "user" ? "text-kn-info" : "text-kn-friendly"
                }`}>
                  {msg.role === "user" ? "OPERATOR" : "ANALYST"}
                </span>
              </div>
              <p className="mt-2 text-sm leading-7 text-gray-300">{msg.content}</p>
              {msg.forkScenarioId ? (
                <Link
                  href={`/scenario/${msg.forkScenarioId}`}
                  className="mt-4 inline-flex rounded-full border border-kn-warning/30 bg-kn-warning/10 px-3 py-1.5 text-[10px] font-mono tracking-[0.22em] text-kn-warning transition hover:border-kn-highlight/40 hover:text-kn-highlight"
                >
                  OPEN FORKED SCENARIO
                </Link>
              ) : null}
            </div>
          ))
        ) : (
          <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4 text-sm leading-7 text-gray-500">
            No analyst dialogue yet. Start by asking why a move occurred, what force posture implies, or how a change would alter the branch.
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-white/10 p-4">
        <div className="rounded-[22px] border border-white/10 bg-white/[0.03] px-4 py-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] tracking-[0.22em] text-gray-500">QUERY CHANNEL</span>
            <kbd className="rounded border border-gray-800 px-2 py-0.5 font-mono text-[10px] text-gray-600">ENTER</kbd>
          </div>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question or change the scenario..."
            className="w-full bg-transparent text-sm text-gray-200 placeholder-gray-600 outline-none"
            disabled={disabled}
          />
        </div>
      </form>
    </div>
  );
}
