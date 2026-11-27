"use client";

interface ScenarioDeleteDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  isDeleting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ScenarioDeleteDialog({
  open,
  title,
  description,
  confirmLabel = "DELETE",
  isDeleting = false,
  onCancel,
  onConfirm,
}: ScenarioDeleteDialogProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Close delete scenario dialog"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-canvas/80 backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) {
          onCancel();
        }
      }}
      onKeyDown={(e) => {
        if (!isDeleting && (e.key === "Escape" || ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget))) {
          e.preventDefault();
          onCancel();
        }
      }}
    >
      <div className="relative mx-4 w-full max-w-xl overflow-hidden border border-kn-hostile/30 bg-kn-bg p-6 hud-panel">
        <div className="pointer-events-none absolute left-0 top-0 h-5 w-5 border-l-2 border-t-2 border-kn-hostile" />
        <div className="pointer-events-none absolute right-0 top-0 h-5 w-5 border-r-2 border-t-2 border-kn-hostile" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-kn-hostile" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-kn-hostile" />

        <p className="hud-kicker text-kn-hostile">Confirm Deletion</p>
        <h2 className="mt-4 text-2xl font-normal text-ink">{title}</h2>
        <p className="mt-3 max-w-lg text-sm leading-7 text-body">{description}</p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="border border-hairline px-4 py-2 text-[11px] font-mono tracking-caption-mono-sm text-body transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            CANCEL
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="border border-kn-hostile/30 bg-kn-hostile/10 px-4 py-2 text-[11px] font-mono tracking-caption-mono-sm text-kn-hostile transition hover:border-kn-hostile/60 hover:bg-kn-hostile/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isDeleting ? "DELETING" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
