"use client";

import { useCallback, useState } from "react";
import PageWrapper from "@/components/PageWrapper";
import {
  saveRecapReadyPreference,
  saveWargameCompletePreference,
  usePushNotifications,
} from "@/hooks/usePushNotifications";
import { useToasts } from "@/hooks/useToasts";
import {
  isWargameSoundEnabled,
  setWargameSoundEnabled,
} from "@/lib/wargame-preferences";
import { playWargameCue } from "@/lib/wargame-sounds";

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
      return "text-ink";
    case "denied":
      return "text-hostile";
    case "default":
      return "text-accent-sunset";
    default:
      return "text-body-mid";
  }
}

export default function NotificationsSettingsPage() {
  const { isGranted, isEnabled, isSupported, permission, setEnabled, notify, request } =
    usePushNotifications();
  const { success, error } = useToasts();
  const [busy, setBusy] = useState(false);
  const [wargameSound, setWargameSound] = useState(() => isWargameSoundEnabled());
  const [notifyWargameComplete, setNotifyWargameComplete] = useState(() => {
    if (typeof window === "undefined") return true;
    const stored = localStorage.getItem("kn_notify_wargame_complete");
    return stored === null ? true : stored === "true";
  });
  const [notifyRecapReady, setNotifyRecapReady] = useState(() => {
    if (typeof window === "undefined") return true;
    const stored = localStorage.getItem("kn_notify_recap_ready");
    return stored === null ? true : stored === "true";
  });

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
        <div className="hud-panel rounded-sm border border-hairline bg-canvas-soft/40 p-6">
          <div className="font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset mb-2">
            CHANNEL STATUS
          </div>
          <p className="text-sm text-ink/60 mb-6">
            Receive desktop alerts when long-running simulations complete, even if this tab is in
            the background.
          </p>

          <div className="flex items-center justify-between border-b border-hairline pb-4 mb-4">
            <div>
              <div className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid uppercase">
                Browser permission
              </div>
              <div className={`font-mono text-lg font-normal mt-1 ${permissionColor(status)}`}>
                {permissionLabel(status)}
              </div>
            </div>
            <div
              className={`w-2.5 h-2.5 rounded-full ${ status === "granted" ? "bg-accent-breeze animate-pulse" : status === "denied" ? "bg-hostile" : "bg-primary" }`}
            />
          </div>

          <label className="flex items-center justify-between gap-4 cursor-pointer group">
            <div>
              <div className="font-mono text-[11px] tracking-caption-mono-sm text-body uppercase">
                Enable desktop notifications
              </div>
              <p className="text-xs text-ink/45 mt-1">
                Prompts the browser for permission and listens for simulation_complete uplinks.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isEnabled && isGranted}
              disabled={busy || !isSupported}
              onClick={() => handleToggle(!(isEnabled && isGranted))}
              className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors ${ isEnabled && isGranted ? "border-accent-breeze/60 bg-accent-breeze/15" : "border-white/15 bg-canvas-soft/40" } ${!isSupported ? "opacity-40 cursor-not-allowed" : "hover:border-white/25"}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full transition-transform ${ isEnabled && isGranted ? "translate-x-5 bg-accent-breeze" : "translate-x-0 bg-body-mid" }`}
              />
            </button>
          </label>
        </div>

        <div className="hud-panel rounded-sm p-6 space-y-4">
          <h2 className="font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset">
            WARGAME DESKTOP ALERTS
          </h2>
          <p className="text-sm text-ink/60">
            Choose which wargame events trigger desktop notifications when the main channel is
            enabled.
          </p>
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="font-mono text-[11px] tracking-caption-mono-sm text-body uppercase">
                Wargame complete
              </div>
              <p className="text-xs text-ink/45 mt-1">
                Alert when a war ends with an outcome.
              </p>
            </div>
            <input
              type="checkbox"
              checked={notifyWargameComplete}
              onChange={(event) => {
                const next = event.target.checked;
                setNotifyWargameComplete(next);
                saveWargameCompletePreference(next);
              }}
              className="h-4 w-4"
            />
          </label>
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="font-mono text-[11px] tracking-caption-mono-sm text-body uppercase">
                Recap ready
              </div>
              <p className="text-xs text-ink/45 mt-1">
                Alert when a cinematic recap finishes generating.
              </p>
            </div>
            <input
              type="checkbox"
              checked={notifyRecapReady}
              onChange={(event) => {
                const next = event.target.checked;
                setNotifyRecapReady(next);
                saveRecapReadyPreference(next);
              }}
              className="h-4 w-4"
            />
          </label>
        </div>

        <div className="hud-panel rounded-sm p-6 space-y-4">
          <h2 className="font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset">
            WARGAME AUDIO CUES
          </h2>
          <p className="text-sm text-ink/60">
            Short tactical tones when turns resolve, escalation thresholds are crossed, or nuclear
            brink is reached during play.
          </p>
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="font-mono text-[11px] tracking-caption-mono-sm text-body uppercase">
                Enable wargame sound cues
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={wargameSound}
              onClick={() => {
                const next = !wargameSound;
                setWargameSound(next);
                setWargameSoundEnabled(next);
                if (next) playWargameCue('resolve');
              }}
              className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors ${
                wargameSound
                  ? 'border-accent-breeze/60 bg-accent-breeze/15'
                  : 'border-white/15 bg-canvas-soft/40'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full transition-transform ${
                  wargameSound ? 'translate-x-5 bg-accent-breeze' : 'translate-x-0 bg-body-mid'
                }`}
              />
            </button>
          </label>
        </div>

        <div className="hud-panel rounded-sm p-6 space-y-4">
          <h2 className="font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset">
            DIAGNOSTIC PING
          </h2>
          <p className="text-sm text-ink/60">
            Fire a test notification to verify the desktop alert channel on this workstation.
          </p>
          <button
            type="button"
            onClick={handleTest}
            disabled={!isSupported}
            className="font-mono text-[11px] font-normal tracking-caption-mono-sm px-6 py-2.5 rounded-sm border border-white/25 bg-canvas-soft text-accent-sunset hover:bg-primary/20 transition-all uppercase disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Send test notification
          </button>
        </div>

        <p className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid uppercase">
          Alerts trigger on simulation_complete, wargame_complete, recap_ready, and turn_ready
          events via the global alerts websocket.
        </p>
      </div>
    </PageWrapper>
  );
}