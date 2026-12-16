"use client";
import { useSyncExternalStore, useState } from "react";
const subscribe = () => () => {};
export function Zone() {
  const zone = useSyncExternalStore(subscribe, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => "UTC");
  return <input type="hidden" name="zone" value={zone}/>;
}
export function DueDate() {
  const [instant, setInstant] = useState("");
  return <label>Waktu follow-up<input type="datetime-local" required onChange={e => {
    const time = new Date(e.target.value);
    setInstant(Number.isFinite(time.getTime()) ? time.toISOString() : "");
  }}/><input type="hidden" name="instant" value={instant}/></label>;
}
