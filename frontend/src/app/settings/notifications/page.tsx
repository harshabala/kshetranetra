"use client";

import { useCallback, useState } from "react";
import PageWrapper from "@/components/PageWrapper";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useToasts } from "@/hooks/useToasts";

type PermissionStatus = "granted" | "denied" | "default" | "unsupported";

function permissionLabel(permission: PermissionStatus): string {
  switch (permission) {
    case "granted":
      return "GRANTED";
    case "denied":
      return "DENIED";
    case "default":
      return "NOT REQUESTED";
    default:
      return "NOT SUPPORTED";
  }
}

function permissionColor(permission: PermissionStatus): string {
  switch (permission) {
    case "granted":
      return "text-[#00ff41]";
    case "denied":
      return "text-[#ff0040]";
    case "default":
      return "text-[#c9983a]";
    default:
      return "text-[#6a788c]";
  }
}

export default function NotificationsSettingsPage() {
  const { isGranted, isEnabled, isSupported, permission, setEnabled, notify, request } =
    usePushNotifications();
  const { success, error } = useToasts();
  const [busy, setBusy] = useState(false);

  const status = (isSupported ? permission : "unsupported") as PermissionStatus;

  const handleToggle = useCallback(
    async (next: boolean) => {
      setBusy(true);
      try {
        if (next) {
          const granted = await request();
          if (!granted) {
            error({
              title: "PERMISSION_DENIED",
              message: "Desktop notifications were not enabled by the browser.",
            });
          } else {
            success({ title: "NOTIFICATIONS_ENABLED", message: "Desktop alerts are now active." });
          }
        } else {
          await setEnabled(false);
          success({ title: "NOTIFICATIONS_DISABLED", message: "Desktop alerts turned off." });
        }
      } finally {
        setBusy(false);
      }
    },
    [error, request, setEnabled, success],
  );

  const handleTest = useCallback(() => {
    if (!isSupported) {
      error({
        title: "NOT_SUPPORTED",
        message: "This browser does not support desktop notifications.",
      });
      return;
    }

    if (!isGranted) {
      error({
        title: "PERMISSION_REQUIRED",
        message: "Enable desktop notifications before sending a test alert.",
      });
      return;
    }

    notify(
      "KshetraNetra — Test Alert",
      "Desktop notification channel operational. Simulation completion alerts will appear here.",
    );
    success({ title: "TEST_SENT", message: "Check your system notification tray." });
  }, [error, isGranted, isSupported, notify, success]);

  return (
    <PageWrapper
      title="NOTIFICATIONS"
      subtitle="DESKTOP ALERT CHANNEL // SIMULATION COMPLETION UPLINK"
    >
      <div className="max-w-2xl space-y-6 pb-20">
        <div className="hud-panel rounded-2xl border-l-4 border-l-[#c9983a] p-6">
          <div className="font-mono text-[10px] tracking-[0.28em] text-[#c9983a] mb-2">
            CHANNEL STATUS
          </div>
          <p className="text-sm text-white/60 mb-6">
            Receive desktop alerts when long-running simulations complete, even if this tab is in
            the background.
          </p>

          <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
            <div>
              <div className="font-mono text-[10px] tracking-[0.22em] text-[#6a788c] uppercase">
                Browser permission
              </div>
              <div className={`font-mono text-lg font-bold mt-1 ${permissionColor(status)}`}>
                {permissionLabel(status)}
              </div>
            </div>
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                status === "granted"
                  ? "bg-[#00ff41] animate-pulse"
                  : status === "denied"
                    ? "bg-[#ff0040]"
                    : "bg-[#c9983a]"
              }`}
            />
          </div>

          <label className="flex items-center justify-between gap-4 cursor-pointer group">
            <div>
              <div className="font-mono text-[11px] tracking-[0.18em] text-[#ddd5c0] uppercase">
                Enable desktop notifications
              </div>
              <p className="text-xs text-white/45 mt-1">
                Prompts the browser for permission and listens for simulation_complete uplinks.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isEnabled && isGranted}
              disabled={busy || !isSupported}
              onClick={() => handleToggle(!(isEnabled && isGranted))}
              className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors ${
                isEnabled && isGranted
                  ? "border-[#00ff41]/60 bg-[#00ff41]/15"
                  : "border-white/15 bg-black/40"
              } ${!isSupported ? "opacity-40 cursor-not-allowed" : "hover:border-[#c9983a]/50"}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full transition-transform ${
                  isEnabled && isGranted
                    ? "translate-x-5 bg-[#00ff41]"
                    : "translate-x-0 bg-[#6a788c]"
                }`}
              />
            </button>
          </label>
        </div>

        <div className="hud-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-mono text-[10px] tracking-[0.28em] text-[#c9983a]">
            DIAGNOSTIC PING
          </h2>
          <p className="text-sm text-white/60">
            Fire a test notification to verify the desktop alert channel on this workstation.
          </p>
          <button
            type="button"
            onClick={handleTest}
            disabled={!isSupported}
            className="font-mono text-[10px] font-black tracking-widest px-6 py-2.5 rounded-xl border border-[#c9983a]/50 bg-[#c9983a]/10 text-[#c9983a] hover:bg-[#c9983a]/20 transition-all uppercase disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Send test notification
          </button>
        </div>

        <p className="font-mono text-[9px] tracking-[0.2em] text-white/35 uppercase">
          Alerts trigger on simulation_complete events with info severity via the global alerts
          websocket.
        </p>
      </div>
    </PageWrapper>
  );
}