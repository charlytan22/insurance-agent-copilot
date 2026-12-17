"use client";
import { useSyncExternalStore, useState } from "react";
const subscribe = () => () => {};
export function Zone() {
  const zone = useSyncExternalStore(subscribe, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => "UTC");
  return <input type="hidden" name="zone" value={zone}/>;
}
export function DueDate({zone}: {zone: string}) {
  const [instant, setInstant] = useState("");
  const offset = {"Asia/Jakarta":7, "Asia/Makassar":8, "Asia/Jayapura":9, "Etc/UTC":0}[zone];
  return <label>Waktu follow-up ({zone})<input type="datetime-local" required onChange={e => {
    const suffix = offset === undefined ? "" : "+0" + offset + ":00";
    const time = new Date(e.target.value + suffix);
    setInstant(Number.isFinite(time.getTime()) ? time.toISOString() : "");
  }}/><input type="hidden" name="instant" value={instant}/></label>;
}
