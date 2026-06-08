"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useGlobalAlerts } from "@/hooks/useGlobalAlerts";
import {
  getNotificationPermission,
  isNotificationSupported,
  requestNotificationPermission,
  sendNotification,
} from "@/services/pushNotifications";

const ENABLED_STORAGE_KEY = "kn_push_notifications_enabled";
const WARGAME_COMPLETE_STORAGE_KEY = "kn_notify_wargame_complete";
const RECAP_READY_STORAGE_KEY = "kn_notify_recap_ready";

function formatSimulationCompleteMessage(scenario?: string, outcome?: string): string {
  const name = scenario ?? "Unknown scenario";
  const result = outcome ?? "completed";
  return `${name} — ${result}`;
}

function loadEnabledPreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(ENABLED_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function loadWargameCompletePreference(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = localStorage.getItem(WARGAME_COMPLETE_STORAGE_KEY);
    return stored === null ? true : stored === "true";
  } catch {
    return true;
  }
}

function loadRecapReadyPreference(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = localStorage.getItem(RECAP_READY_STORAGE_KEY);
    return stored === null ? true : stored === "true";
  } catch {
    return true;
  }
}

function saveEnabledPreference(enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ENABLED_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // ignore
  }
}

export function saveWargameCompletePreference(enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(WARGAME_COMPLETE_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // ignore
  }
}

export function saveRecapReadyPreference(enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(RECAP_READY_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // ignore
  }
}

function readGranted(): boolean {
  return getNotificationPermission() === "granted";
}

function canNotify(): boolean {
  return loadEnabledPreference() && readGranted();
}

export function usePushNotifications() {
  const [isGranted, setIsGranted] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);

  useEffect(() => {
    setIsGranted(readGranted());
    setIsEnabled(loadEnabledPreference());
  }, []);

  const request = useCallback(async () => {
    const granted = await requestNotificationPermission();
    setIsGranted(granted);
    if (granted) {
      setIsEnabled(true);
      saveEnabledPreference(true);
    }
    return granted;
  }, []);

  const setEnabled = useCallback(async (enabled: boolean) => {
    if (enabled) {
      const granted = await requestNotificationPermission();
      setIsGranted(granted);
      if (granted) {
        setIsEnabled(true);
        saveEnabledPreference(true);
        return true;
      }
      setIsEnabled(false);
      saveEnabledPreference(false);
      return false;
    }

    setIsEnabled(false);
    saveEnabledPreference(false);
    return false;
  }, []);

  const notify = useCallback((title: string, body: string) => {
    if (!canNotify()) return;
    sendNotification(title, body);
  }, []);

  return {
    isGranted,
    isEnabled,
    isSupported: isNotificationSupported(),
    permission: getNotificationPermission(),
    request,
    setEnabled,
    notify,
  };
}

function useWargameAlertNotifications() {
  const { latestAlert } = useGlobalAlerts();
  const lastNotifiedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!latestAlert) return;
    if (!canNotify()) return;

    const alertType = latestAlert.type;
    if (
      alertType !== "simulation_complete" &&
      alertType !== "wargame_complete" &&
      alertType !== "recap_ready" &&
      alertType !== "turn_ready"
    ) {
      return;
    }

    if (alertType === "wargame_complete" && !loadWargameCompletePreference()) {
      return;
    }
    if (alertType === "recap_ready" && !loadRecapReadyPreference()) {
      return;
    }
    if (alertType === "simulation_complete" && latestAlert.severity !== "info") {
      return;
    }

    const signature = JSON.stringify(latestAlert);
    if (lastNotifiedRef.current === signature) return;
    lastNotifiedRef.current = signature;

    if (alertType === "simulation_complete") {
      const body = formatSimulationCompleteMessage(latestAlert.scenario, latestAlert.outcome);
      sendNotification("Simulation complete", body);
      return;
    }

    if (alertType === "wargame_complete") {
      const title = latestAlert.title ?? "Wargame complete";
      const outcome = latestAlert.outcome ?? "finished";
      sendNotification(title, `War ended — ${outcome}`);
      return;
    }

    if (alertType === "recap_ready") {
      const title = latestAlert.title ?? "Cinematic recap ready";
      sendNotification("Recap ready", `${title} — your war reel is ready to watch.`);
      return;
    }

    if (alertType === "turn_ready") {
      const title = latestAlert.title ?? "Turn ready";
      sendNotification(title, "Your next turn is ready for orders.");
    }
  }, [latestAlert]);
}

/** Mount in the app shell to deliver desktop alerts for global simulation and wargame events. */
export function PushNotificationListener() {
  useWargameAlertNotifications();
  return null;
}