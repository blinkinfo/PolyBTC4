// PolyBTC — Constants & Endpoints
// Polymarket CLOB V2, WebSocket, Gamma, Exchange feeds

export const CLOB_REST_BASE = "https://clob.polymarket.com";
export const GAMMA_API_BASE = "https://gamma-api.polymarket.com";

export const WS_CLOB_MARKET = "wss://ws-subscriptions-clob.polymarket.com/ws/market";
export const WS_CLOB_USER = "wss://ws-subscriptions-clob.polymarket.com/ws/user";
export const WS_RTDS = "wss://ws-live-data.polymarket.com";
export const WS_BINANCE = "wss://stream.binance.com:9443/ws";
export const WS_COINBASE = "wss://advanced-trade-ws.coinbase.com";

export const HEARTBEAT_INTERVAL_MS = 10_000;
export const RTDS_HEARTBEAT_INTERVAL_MS = 5_000;
export const RECONNECT_BASE_MS = 1_000;
export const RECONNECT_MAX_MS = 30_000;

export const CHAIN_ID = 137; // Polygon mainnet

export const WINDOW_SECONDS = 300; // 5 minutes
export const CLOSING_SECONDS = 20; // final 20s
export const PRE_WINDOW_SECONDS = 60; // market discoverable 60s before

export type SignatureType = 0 | 1 | 2 | 3;
export const SIG_TYPE_LABELS: Record<SignatureType, string> = {
  0: "EOA",
  1: "POLY_PROXY",
  2: "GNOSIS_SAFE",
  3: "POLY_1271",
};

export type OrderStatus = "pending" | "placed" | "matched" | "confirmed" | "rejected" | "cancelled";
export type LifecyclePhase = "pre-window" | "active" | "closing" | "resolved";

export interface PriceLevel {
  price: string;
  size: string;
}

export interface OrderBookState {
  bids: PriceLevel[];
  asks: PriceLevel[];
  lastUpdate: number;
}

export interface MarketWindow {
  slug: string;
  title: string;
  startTimestamp: number;
  endTimestamp: number;
  conditionId: string;
  upTokenId: string;
  downTokenId: string;
  openingPrice: number | null;
  finalPrice: number | null;
  phase: LifecyclePhase;
  resolved: boolean;
  winner: "up" | "down" | null;
}

export interface Position {
  id: string;
  tokenId: string;
  side: "up" | "down";
  size: number;
  avgEntryPrice: number;
  currentPrice: number;
  unrealizedPnl: number;
  marketSlug: string;
  timestamp: number;
}

export interface TradeOrder {
  id: string;
  marketSlug: string;
  tokenId: string;
  side: "BUY" | "SELL";
  amount: number;
  price: number;
  status: OrderStatus;
  timestamp: number;
  error?: string;
}

export interface PaperFill {
  id: string;
  orderId: string;
  side: "BUY" | "SELL";
  price: number;
  size: number;
  timestamp: number;
}

export interface ApiCredentials {
  key: string;
  secret: string;
  passphrase: string;
}

export interface WalletState {
  privateKeyEncrypted: string | null;
  address: string | null;
  apiCreds: ApiCredentials | null;
  signatureType: SignatureType;
  funderAddress: string | null;
  isPaperMode: boolean;
}
