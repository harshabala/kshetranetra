"use client";

import { useState } from "react";
import { fetchApi } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

export default function AccountEmailSection() {
  const { user, isGuest, refreshUser } = useAuth();
  const [newEmail, setNewEmail] = useState("");
  const [changing, setChanging] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!user || isGuest) {
    return null;
  }

  const needsVerification = !user.email_verified || Boolean(user.pending_email);

  const handleResend = async () => {
    setResending(true);
    setError(null);
    setMessage(null);
    try {
      const result = await fetchApi<{ message: string }>("/api/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setMessage(result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend verification");
    } finally {
      setResending(false);
    }
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setChanging(true);
    setError(null);
    setMessage(null);
    try {
      const result = await fetchApi<{ message: string; pending_email: string }>(
        "/api/auth/change-email",
        {
          method: "POST",
          body: JSON.stringify({ new_email: newEmail }),
        }
      );
      setMessage(result.message);
      setNewEmail("");
      await refreshUser();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to change email");
    } finally {
      setChanging(false);
    }
  };

  return (
    <div className="kn-card p-6">
      <h2 className="font-mono text-caption-mono uppercase tracking-caption-mono text-ink mb-4">
        ACCOUNT EMAIL
      </h2>
      <p className="text-body-sm text-body-mid mb-2">
        Signed in as <span className="text-ink">{user.email}</span>
      </p>
      {user.pending_email && (
        <p className="text-body-sm text-accent-sunset mb-4">
          Pending change to {user.pending_email} — check that inbox for a confirmation link.
        </p>
      )}

      {needsVerification && (
        <div className="mb-4 rounded-sm border border-accent-sunset/40 bg-canvas-soft p-4">
          <p className="text-body-sm text-body mb-3">
            Your email is not verified yet. You can use the app, but please confirm your address.
          </p>
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="inline-flex items-center rounded-pill border border-accent-sunset/40 px-4 py-2 font-mono text-body-sm text-accent-sunset transition hover:bg-accent-sunset/10 disabled:opacity-50"
          >
            {resending ? "Sending…" : "Resend verification email"}
          </button>
        </div>
      )}

      <form onSubmit={handleChangeEmail} className="space-y-3">
        <label htmlFor="newEmail" className="block font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid">
          Change email
        </label>
        <input
          id="newEmail"
          type="email"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          placeholder="new-address@example.com"
          className="w-full rounded-sm border border-hairline bg-canvas px-3 py-2 text-body-sm text-ink"
          required
        />
        <button
          type="submit"
          disabled={changing || !newEmail}
          className="inline-flex items-center rounded-pill border border-accent-breeze/40 px-4 py-2 font-mono text-body-sm text-accent-breeze transition hover:bg-accent-breeze/10 disabled:opacity-50"
        >
          {changing ? "Sending confirmation…" : "Send confirmation to new email"}
        </button>
      </form>

      {message && (
        <p className="mt-3 font-mono text-body-sm text-accent-breeze" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="mt-3 font-mono text-body-sm text-kn-hostile" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}