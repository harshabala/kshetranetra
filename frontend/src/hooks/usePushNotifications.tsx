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

function saveEnabledPreference(enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ENABLED_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // ignore
  }
}

function readGranted(): boolean {
  return getNotificationPermission() === "granted";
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
    if (!loadEnabledPreference() || !readGranted()) return;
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

function useSimulationCompleteNotifications() {
  const { latestAlert } = useGlobalAlerts();
  const lastNotifiedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!latestAlert) return;
    if (latestAlert.type !== "simulation_complete") return;
    if (latestAlert.severity !== "info") return;
    if (!loadEnabledPreference() || !readGranted()) return;

    const signature = JSON.stringify({
      type: latestAlert.type,
      scenario: latestAlert.scenario,
      outcome: latestAlert.outcome,
      severity: latestAlert.severity,
      message: latestAlert.message,
    });

    if (lastNotifiedRef.current === signature) return;
    lastNotifiedRef.current = signature;

    const body = formatSimulationCompleteMessage(latestAlert.scenario, latestAlert.outcome);
    sendNotification("Simulation complete", body);
  }, [latestAlert]);
}

/** Mount in the app shell to deliver desktop alerts for global simulation events. */
export function PushNotificationListener() {
  useSimulationCompleteNotifications();
  return null;
}