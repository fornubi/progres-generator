import type { Shift } from "./report";

/** Tanggal dan shift saat ini menurut WIB, karena server Vercel memakai UTC. */
export function sekarangWib(): { tanggal: string; shift: Shift } {
  const wib = new Date(Date.now() + 7 * 3600_000);
  return { tanggal: wib.toISOString().slice(0, 10), shift: wib.getUTCHours() < 12 ? "pagi" : "sore" };
}
