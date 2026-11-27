"use client";

interface AccountDeleteDialogProps {
  open: boolean;
  password: string;
  confirmChecked: boolean;
  isDeleting?: boolean;
  error?: string | null;
  onPasswordChange: (value: string) => void;
  onConfirmCheckedChange: (value: boolean) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function AccountDeleteDialog({
  open,
  password,
  confirmChecked,
  isDeleting = false,
  error = null,
  onPasswordChange,
  onConfirmCheckedChange,
  onCancel,
  onConfirm,
}: AccountDeleteDialogProps) {
  if (!open) {
    return null;
  }

  const canSubmit = password.length > 0 && confirmChecked && !isDeleting;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Close delete account dialog"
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

        <p className="hud-kicker text-kn-hostile">Delete Account</p>
        <h2 className="mt-4 text-2xl font-normal text-ink">Permanently Erase Your Account</h2>
        <p className="mt-3 max-w-lg text-sm leading-7 text-body">
          This removes your profile, scenarios, simulation runs, wargame sessions, chat history,
          notes, and share links. This action cannot be undone.
        </p>

        <div className="mt-5 space-y-4">
          <label className="block">
            <span className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid">
              Confirm password
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              disabled={isDeleting}
              autoComplete="current-password"
              className="mt-2 w-full rounded border border-hairline bg-canvas px-3 py-2 text-body-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze transition focus:border-kn-hostile/50"
              placeholder="Enter your password"
            />
          </label>

          <label className="flex items-start gap-3 text-sm text-body">
            <input
              type="checkbox"
              checked={confirmChecked}
              onChange={(e) => onConfirmCheckedChange(e.target.checked)}
              disabled={isDeleting}
              className="mt-1"
            />
            <span>
              I understand this permanently deletes my account and all associated personal data.
            </span>
          </label>

          {error && (
            <p className="font-mono text-body-sm text-kn-hostile" role="alert">
              {error}
            </p>
          )}
        </div>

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
            disabled={!canSubmit}
            className="border border-kn-hostile/30 bg-kn-hostile/10 px-4 py-2 text-[11px] font-mono tracking-caption-mono-sm text-kn-hostile transition hover:border-kn-hostile/60 hover:bg-kn-hostile/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isDeleting ? "DELETING" : "DELETE MY ACCOUNT"}
          </button>
        </div>
      </div>
    </div>
  );
}