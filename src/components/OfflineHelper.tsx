"use client";

import { useEffect } from "react";
import { syncNow } from "@/lib/offlineStore";

// On every page: set up "play without signal" (the service worker), and send any answers played offline
// as soon as there's signal. Shows nothing.
export function OfflineHelper() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker
        .register("/sw.js")
        .then(async (reg) => {
          // Once per visit, refresh the phone's copy of the offline page (it may be from an older version).
          if (!navigator.onLine || sessionStorage.getItem("catalyst:sw-fresh")) return;
          sessionStorage.setItem("catalyst:sw-fresh", "1");
          const sw = reg.active ?? (await navigator.serviceWorker.ready).active;
          sw?.postMessage("refresh");
        })
        .catch(() => {});
    }
    void syncNow();
    const send = () => void syncNow();
    window.addEventListener("online", send);
    return () => window.removeEventListener("online", send);
  }, []);
  return null;
}
