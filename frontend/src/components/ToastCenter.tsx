"use client";

import { useToasts, type ToastTone } from "@/hooks/useToasts";
import { Button, Card, Eyebrow } from "@/components/ui";

const toneStyles: Record<
  ToastTone,
  { border: string; accent: string; dot: string }
> = {
  info: {
    border: "border-accent-twilight/30",
    accent: "text-accent-twilight",
    dot: "border-accent-twilight/40 bg-accent-twilight/10",
  },
  success: {
    border: "border-accent-breeze/30",
    accent: "text-accent-breeze",
    dot: "border-accent-breeze/40 bg-accent-breeze/10",
  },
  warning: {
    border: "border-accent-sunset/30",
    accent: "text-accent-sunset",
    dot: "border-accent-sunset/40 bg-accent-sunset/10",
  },
  error: {
    border: "border-hostile/30",
    accent: "text-hostile",
    dot: "border-hostile/40 bg-hostile/10",
  },
};

export default function ToastCenter() {
  const { toasts, dismissToast } = useToasts();

  return (
    <div
      className="pointer-events-none fixed right-4 top-4 z-[80] flex w-[min(92vw,28rem)] flex-col gap-3 sm:right-6 sm:top-6"
      aria-live="polite"
      aria-relevant="additions removals"
      aria-atomic="true"
    >
      {toasts.map((toast, index) => {
        const tone = toneStyles[toast.tone || "info"];

        return (
          <Card
            key={toast.id}
            padding="md"
            className={[
              "toast-enter pointer-events-auto transition-all duration-200",
              tone.border,
            ].join(" ")}
            style={{
              transform: `translateY(${index * 2}px)`,
            }}
          >
            <div className="flex gap-4">
              <div className={`mt-1 h-3 w-3 shrink-0 rounded-full border ${tone.dot}`} />

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Eyebrow className={tone.accent}>{toast.title}</Eyebrow>
                    {toast.message ? (
                      <p className="mt-2 text-body-sm leading-5 text-body">{toast.message}</p>
                    ) : null}
                  </div>

                  <Button
                    type="button"
                    variant="outline-sm"
                    onClick={() => dismissToast(toast.id)}
                    className="shrink-0 text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid"
                    aria-label={`Dismiss ${toast.title}`}
                  >
                    Close
                  </Button>
                </div>

                {toast.action ? (
                  <div className="mt-3">
                    <Button
                      type="button"
                      variant="outline-sm"
                      onClick={() => {
                        toast.action?.onClick();
                        if (toast.action?.dismissOnClick !== false) {
                          dismissToast(toast.id);
                        }
                      }}
                      className={tone.accent}
                    >
                      {toast.action.label}
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}