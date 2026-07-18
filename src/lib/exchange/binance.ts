// PolyBTC — Binance BTCUSDT WebSocket ticker feed
import { WS_BINANCE, RECONNECT_BASE_MS, RECONNECT_MAX_MS } from "../constants";

export interface BinanceTicker {
  symbol: string;
  lastPrice: number;
  priceChangePercent: number;
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  volume: number;
}

type TickerCallback = (ticker: BinanceTicker) => void;

let ws: WebSocket | null = null;
let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
let backoff = RECONNECT_BASE_MS;
let callbacks: TickerCallback[] = [];

export function subscribeBinanceTicker(cb: TickerCallback): () => void {
  callbacks.push(cb);

  if (callbacks.length === 1) {
    connect();
  }

  return () => {
    callbacks = callbacks.filter((c) => c !== cb);
    if (callbacks.length === 0) {
      disconnect();
    }
  };
}

function connect(): void {
  if (ws?.readyState === WebSocket.OPEN) return;

  ws = new WebSocket(`${WS_BINANCE}/btcusdt@ticker`);

  ws.onmessage = (event) => {
    try {
      const raw = JSON.parse(event.data);
      const ticker: BinanceTicker = {
        symbol: raw.s,
        lastPrice: parseFloat(raw.c),
        priceChangePercent: parseFloat(raw.P),
        openPrice: parseFloat(raw.o),
        highPrice: parseFloat(raw.h),
        lowPrice: parseFloat(raw.l),
        volume: parseFloat(raw.v),
      };
      for (const cb of callbacks) cb(ticker);
    } catch {}
  };

  ws.onclose = () => {
    ws = null;
    scheduleReconnect();
  };

  ws.onerror = () => {
    ws?.close();
  };

  backoff = RECONNECT_BASE_MS;
}

function scheduleReconnect(): void {
  if (reconnectTimeout) clearTimeout(reconnectTimeout);
  reconnectTimeout = setTimeout(() => {
    if (callbacks.length > 0) connect();
  }, backoff);
  backoff = Math.min(backoff * 2, RECONNECT_MAX_MS);
}

function disconnect(): void {
  if (reconnectTimeout) clearTimeout(reconnectTimeout);
  ws?.close();
  ws = null;
}
