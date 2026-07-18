// PolyBTC — Coinbase BTC-USD WebSocket ticker feed
import { WS_COINBASE, RECONNECT_BASE_MS, RECONNECT_MAX_MS } from "../constants";

export interface CoinbaseTicker {
  product_id: string;
  price: number;
  open_24h: number;
  best_bid: number;
  best_ask: number;
  volume_24h: number;
}

type TickerCallback = (ticker: CoinbaseTicker) => void;

let ws: WebSocket | null = null;
let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
let backoff = RECONNECT_BASE_MS;
let callbacks: TickerCallback[] = [];

export function subscribeCoinbaseTicker(cb: TickerCallback): () => void {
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

  ws = new WebSocket(WS_COINBASE);

  ws.onopen = () => {
    ws?.send(
      JSON.stringify({
        type: "subscribe",
        product_ids: ["BTC-USD"],
        channel: "ticker",
      })
    );
  };

  ws.onmessage = (event) => {
    try {
      const raw = JSON.parse(event.data);
      if (raw.type === "ticker" && raw.product_id === "BTC-USD") {
        const ticker: CoinbaseTicker = {
          product_id: raw.product_id,
          price: parseFloat(raw.price),
          open_24h: parseFloat(raw.open_24h),
          best_bid: parseFloat(raw.best_bid),
          best_ask: parseFloat(raw.best_ask),
          volume_24h: parseFloat(raw.volume_24h),
        };
        for (const cb of callbacks) cb(ticker);
      }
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
