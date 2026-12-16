"use client";

import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 15_000);
  return () => window.clearInterval(id);
}

const getMinuteSnapshot = () => Math.floor(Date.now() / MINUTE);
const getServerSnapshot = () => null;

/** Sisa waktu sesi 24 jam, diperbarui tiap menit di browser. */
export function SessionRemaining({ expiresAt }: { expiresAt: number }) {
  const nowMinute = useSyncExternalStore(subscribe, getMinuteSnapshot, getServerSnapshot);
  if (nowMinute === null) return <>Sesi 24j</>;
  const minutes = Math.max(0, Math.floor(expiresAt / MINUTE) - nowMinute);
  const hours = Math.floor(minutes / 60);
  return (
    <>
      Sesi 24j · sisa {hours}j {String(minutes % 60).padStart(2, "0")}m
    </>
  );
}
