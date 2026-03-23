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
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) {
          onCancel();
        }
      }}
    >
      <div className="relative mx-4 w-full max-w-xl overflow-hidden rounded-[28px] border border-kn-hostile/30 bg-kn-bg p-6 shadow-2xl shadow-black/60">
        <div className="pointer-events-none absolute left-0 top-0 h-5 w-5 border-l-2 border-t-2 border-kn-hostile" />
        <div className="pointer-events-none absolute right-0 top-0 h-5 w-5 border-r-2 border-t-2 border-kn-hostile" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-kn-hostile" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-kn-hostile" />

        <p className="hud-kicker text-kn-hostile">Confirm Deletion</p>
        <h2 className="mt-4 text-2xl font-semibold text-white">{title}</h2>
        <p className="mt-3 max-w-lg text-sm leading-7 text-gray-400">{description}</p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-full border border-white/10 px-4 py-2 text-[10px] font-mono tracking-[0.22em] text-gray-400 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            CANCEL
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="rounded-full border border-kn-hostile/30 bg-kn-hostile/10 px-4 py-2 text-[10px] font-mono tracking-[0.22em] text-kn-hostile transition hover:border-kn-hostile/60 hover:bg-kn-hostile/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isDeleting ? "DELETING" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
