"use client";

import { useState, type FormEvent } from "react";
import { Button, Card, CardContent, CardDescription, CardHeader, Eyebrow, Input } from "@/components/ui";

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
    <Card padding="none" className="flex h-full flex-col rounded-none border-l border-hairline">
      <CardHeader className="border-b border-hairline p-4 mb-0">
        <div className="flex items-center justify-between">
          <div>
            <Eyebrow className="text-accent-breeze">AI Analyst</Eyebrow>
            <CardDescription className="mt-2">
              Ask for rationale, escalation analysis, or fork conditions.
            </CardDescription>
          </div>
          <div className="rounded-pill border border-hairline bg-canvas-soft px-3 py-1 font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-accent-breeze">
            Ready
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length > 0 ? (
          messages.map((msg, i) => (
            <Card
              key={i}
              padding="md"
              className={`max-w-[94%] text-body-sm ${
                msg.role === "user"
                  ? "ml-auto border-accent-twilight/30 bg-canvas-soft"
                  : "border-hairline bg-canvas-soft"
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <Eyebrow
                  className={`text-caption-mono-sm ${
                    msg.role === "user" ? "text-accent-twilight" : "text-accent-breeze"
                  }`}
                >
                  {msg.role === "user" ? "Operator" : "Analyst"}
                </Eyebrow>
              </div>
              <p className="mt-2 text-body-md leading-relaxed text-body">{msg.content}</p>
              {msg.forkScenarioId ? (
                <Button
                  variant="outline-sm"
                  href={`/scenario/${msg.forkScenarioId}`}
                  className="mt-4 text-accent-sunset"
                >
                  Open forked scenario
                </Button>
              ) : null}
            </Card>
          ))
        ) : (
          <Card padding="md" className="bg-canvas-soft text-body-md leading-relaxed text-body-mid">
            No analyst dialogue yet. Start by asking why a move occurred, what force posture implies, or how a change would alter the branch.
          </Card>
        )}
      </CardContent>

      <form onSubmit={handleSubmit} className="border-t border-hairline p-4">
        <Card padding="md" className="bg-canvas-soft">
          <div className="mb-2 flex items-center justify-between">
            <Eyebrow className="text-caption-mono-sm text-body-mid">Query channel</Eyebrow>
            <kbd className="rounded-sm border border-hairline px-2 py-0.5 font-mono text-caption-mono-sm text-body-mid">
              Enter
            </kbd>
          </div>
          <Input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question or change the scenario..."
            className="border-0 bg-transparent px-0 py-0 focus:border-0"
            disabled={disabled}
          />
        </Card>
      </form>
    </Card>
  );
}