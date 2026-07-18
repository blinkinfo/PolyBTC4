// PolyBTC — Utility functions

export function getWindowStart(now: number = Date.now()): number {
  return Math.floor(now / 1000 / 300) * 300;
}

export function getCurrentWindowSlug(): string {
  return `btc-updown-5m-${getWindowStart()}`;
}

export function getNextWindowSlug(offset: number = 1): string {
  return `btc-updown-5m-${getWindowStart() + offset * 300}`;
}

export function getWindowStartForSlug(slug: string): number {
  const match = slug.match(/btc-updown-5m-(\d+)/);
  return match ? parseInt(match[1], 10) : 0;
}

export function getPhaseForWindow(windowStart: number, now: number = Date.now()): "pre-window" | "active" | "closing" | "resolved" {
  const nowSec = Math.floor(now / 1000);
  const endSec = windowStart + 300;
  if (nowSec < windowStart) return "pre-window";
  if (nowSec >= endSec) return "resolved";
  if (nowSec >= endSec - 20) return "closing";
  return "active";
}

export function secondsRemaining(windowStart: number, now: number = Date.now()): number {
  const end = (windowStart + 300) * 1000;
  return Math.max(0, Math.floor((end - now) / 1000));
}

export function formatPrice(value: number | string, decimals: number = 2): string {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(n)) return "—";
  return n.toFixed(decimals);
}

export function formatUSD(value: number | string): string {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(n)) return "$—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(n);
}

export function formatShares(value: number, decimals: number = 2): string {
  return `${value.toFixed(decimals)} shares`;
}

export function formatPnl(value: number): string {
  const sign = value >= 0 ? "+" : "";
  return `${sign}${formatUSD(value)}`;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function safeJsonParse<T>(str: string, fallback: T): T {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}
