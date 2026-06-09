"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AccountDeleteDialog from "@/components/AccountDeleteDialog";
import { AuthManager } from "@/lib/auth";
import { fetchApi } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

export default function YourDataSection() {
  const router = useRouter();
  const { user, isGuest, logout } = useAuth();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const canManageAccount = Boolean(user) && !isGuest && user?.role !== "admin" && user?.role !== "guest";

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const token = AuthManager.getToken();
      const response = await fetch("/api/auth/export", {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        let detail = "Export failed";
        try {
          const body = await response.json();
          detail = typeof body.detail === "string" ? body.detail : detail;
        } catch {
          detail = response.statusText || detail;
        }
        throw new Error(detail);
      }

      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") || "";
      const filenameMatch = disposition.match(/filename="([^"]+)"/);
      const filename = filenameMatch?.[1] || `kshetranetra-data-export-${user?.id || "account"}.json`;

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "Export failed");
    } finally {
      setExporting(false);
    }
  };

  const resetDeleteState = () => {
    setDeleteOpen(false);
    setDeletePassword("");
    setDeleteConfirm(false);
    setDeleteError(null);
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await fetchApi<{ message: string }>("/api/auth/account", {
        method: "DELETE",
        body: JSON.stringify({
          password: deletePassword,
          confirm: deleteConfirm,
        }),
      });
      await logout();
      router.push("/login");
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Account deletion failed");
    } finally {
      setDeleting(false);
    }
  };

  if (!user || isGuest) {
    return (
      <div className="kn-card p-6">
        <h2 className="font-mono text-caption-mono uppercase tracking-caption-mono text-ink mb-4">
          YOUR DATA
        </h2>
        <p className="text-body-sm text-body-mid">
          Sign in with a registered account to export personal data or delete your account.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="kn-card p-6">
        <h2 className="font-mono text-caption-mono uppercase tracking-caption-mono text-ink mb-4">
          YOUR DATA
        </h2>
        <p className="text-body-sm text-body-mid mb-4">
          Download a JSON copy of your profile, scenarios, simulation runs, wargame sessions, chat
          messages, and notes. You can also permanently delete your account and associated data.
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex items-center rounded-pill border border-accent-breeze/40 px-4 py-2 font-mono text-body-sm text-accent-breeze transition hover:bg-accent-breeze/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting ? "Preparing export…" : "Export My Data"}
          </button>

          {canManageAccount ? (
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center rounded-pill border border-kn-hostile/40 px-4 py-2 font-mono text-body-sm text-kn-hostile transition hover:bg-kn-hostile/10"
            >
              Delete Account
            </button>
          ) : (
            <p className="self-center text-body-sm text-body-mid">
              Admin and guest accounts cannot be deleted here.
            </p>
          )}
        </div>

        {exportError && (
          <p className="mt-3 font-mono text-body-sm text-kn-hostile" role="alert">
            {exportError}
          </p>
        )}
      </div>

      <AccountDeleteDialog
        open={deleteOpen}
        password={deletePassword}
        confirmChecked={deleteConfirm}
        isDeleting={deleting}
        error={deleteError}
        onPasswordChange={setDeletePassword}
        onConfirmCheckedChange={setDeleteConfirm}
        onCancel={resetDeleteState}
        onConfirm={handleDeleteAccount}
      />
    </>
  );
}