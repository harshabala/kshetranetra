"use client";

import { useToasts, type ToastTone } from "@/hooks/useToasts";

const toneStyles: Record<
  ToastTone,
  { ring: string; border: string; text: string; badge: string; glow: string }
> = {
  info: {
    ring: "from-kn-info/20 via-kn-info/10 to-transparent",
    border: "border-kn-info/30",
    text: "text-kn-info",
    badge: "bg-kn-info/10 text-kn-info border-kn-info/20",
    glow: "shadow-[0_18px_45px_rgba(72,175,255,0.18)]",
  },
  success: {
    ring: "from-kn-friendly/20 via-kn-friendly/10 to-transparent",
    border: "border-kn-friendly/30",
    text: "text-kn-friendly",
    badge: "bg-kn-friendly/10 text-kn-friendly border-kn-friendly/20",
    glow: "shadow-[0_18px_45px_rgba(66,245,182,0.18)]",
  },
  warning: {
    ring: "from-kn-warning/20 via-kn-warning/10 to-transparent",
    border: "border-kn-warning/30",
    text: "text-kn-warning",
    badge: "bg-kn-warning/10 text-kn-warning border-kn-warning/20",
    glow: "shadow-[0_18px_45px_rgba(255,142,43,0.18)]",
  },
  error: {
    ring: "from-kn-hostile/20 via-kn-hostile/10 to-transparent",
    border: "border-kn-hostile/30",
    text: "text-kn-hostile",
    badge: "bg-kn-hostile/10 text-kn-hostile border-kn-hostile/20",
    glow: "shadow-[0_18px_45px_rgba(255,77,109,0.2)]",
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
          <article
            key={toast.id}
            className={[
              "toast-enter pointer-events-auto relative overflow-hidden rounded-[22px] border bg-[rgba(8,13,24,0.92)] px-4 py-4 backdrop-blur-md transition-all duration-200",
              tone.border,
              tone.glow,
            ].join(" ")}
            style={{
              transform: `translateY(${index * 2}px)`,
            }}
          >
            <div className={`absolute inset-0 bg-gradient-to-r ${tone.ring} opacity-60`} />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

            <div className="relative flex gap-4">
              <div className={`mt-1 h-3 w-3 rounded-full border ${tone.badge} shadow-[0_0_16px_currentColor]`} />

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className={`hud-kicker ${tone.text}`}>{toast.title}</p>
                    {toast.message ? (
                      <p className="mt-2 text-sm leading-6 text-gray-300">{toast.message}</p>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={() => dismissToast(toast.id)}
                    className="rounded-full border border-white/10 px-2 py-1 font-mono text-[9px] tracking-[0.24em] text-gray-500 transition hover:border-white/20 hover:text-gray-200"
                    aria-label={`Dismiss ${toast.title}`}
                  >
                    CLOSE
                  </button>
                </div>

                {toast.action ? (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => {
                        toast.action?.onClick();
                        if (toast.action?.dismissOnClick !== false) {
                          dismissToast(toast.id);
                        }
                      }}
                      className={`rounded-full border px-3 py-1.5 font-mono text-[10px] tracking-[0.2em] transition ${tone.badge}`}
                    >
                      {toast.action.label}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
