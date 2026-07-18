// PolyBTC — Market store (Zustand): current window, order book, prices, lifecycle
"use client";

import { create } from "zustand";
import type { MarketWindow, OrderBookState, PriceLevel, LifecyclePhase } from "@/lib/constants";

interface MarketState {
  currentWindow: MarketWindow | null;
  orderBooks: Record<string, OrderBookState>; // tokenId -> book
  lastTradePrices: Record<string, number>; // tokenId -> price
  bestBidAsk: { bestBid: number; bestAsk: number; timestamp: number };
  oraclePrice: number | null; // Chainlink BTC/USD
  openingPrice: number | null;
  binancePrice: number | null;
  coinbasePrice: number | null;
  phase: LifecyclePhase;
  secondsRemaining: number;
  isConnected: boolean;
  lastWindowResults: { slug: string; winner: "up" | "down"; ts: number }[];

  setCurrentWindow: (w: MarketWindow) => void;
  updateOrderBook: (tokenId: string, bids: PriceLevel[], asks: PriceLevel[]) => void;
  updatePriceChange: (tokenId: string, side: "BUY" | "SELL", price: string, size: string) => void;
  setLastTradePrice: (tokenId: string, price: number) => void;
  setBestBidAsk: (bestBid: number, bestAsk: number) => void;
  setOraclePrice: (price: number) => void;
  setOpeningPrice: (price: number) => void;
  setBinancePrice: (price: number) => void;
  setCoinbasePrice: (price: number) => void;
  setPhase: (phase: LifecyclePhase) => void;
  setSecondsRemaining: (secs: number) => void;
  setConnected: (v: boolean) => void;
  addWindowResult: (slug: string, winner: "up" | "down") => void;
}

export const useMarketStore = create<MarketState>((set) => ({
  currentWindow: null,
  orderBooks: {},
  lastTradePrices: {},
  bestBidAsk: { bestBid: 0, bestAsk: 1, timestamp: 0 },
  oraclePrice: null,
  openingPrice: null,
  binancePrice: null,
  coinbasePrice: null,
  phase: "pre-window",
  secondsRemaining: 0,
  isConnected: false,
  lastWindowResults: [],

  setCurrentWindow: (w) => set({ currentWindow: w }),

  updateOrderBook: (tokenId, bids, asks) =>
    set((s) => ({
      orderBooks: { ...s.orderBooks, [tokenId]: { bids, asks, lastUpdate: Date.now() } },
    })),

  updatePriceChange: (tokenId, side, price, size) =>
    set((s) => {
      const book = s.orderBooks[tokenId] ?? { bids: [], asks: [], lastUpdate: 0 };
      const levels = side === "BUY" ? [...book.bids] : [...book.asks];
      const idx = levels.findIndex((l) => l.price === price);

      if (parseFloat(size) === 0) {
        if (idx !== -1) levels.splice(idx, 1);
      } else {
        if (idx !== -1) levels[idx] = { price, size };
        else {
          levels.push({ price, size });
          levels.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
          if (side === "SELL") levels.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
        }
      }

      return {
        orderBooks: {
          ...s.orderBooks,
          [tokenId]: {
            ...book,
            bids: side === "BUY" ? levels : book.bids,
            asks: side === "SELL" ? levels : book.asks,
            lastUpdate: Date.now(),
          },
        },
      };
    }),

  setLastTradePrice: (tokenId, price) =>
    set((s) => ({ lastTradePrices: { ...s.lastTradePrices, [tokenId]: price } })),

  setBestBidAsk: (bestBid, bestAsk) =>
    set({ bestBidAsk: { bestBid, bestAsk, timestamp: Date.now() } }),

  setOraclePrice: (price) => set({ oraclePrice: price }),
  setOpeningPrice: (price) => set({ openingPrice: price }),
  setBinancePrice: (price) => set({ binancePrice: price }),
  setCoinbasePrice: (price) => set({ coinbasePrice: price }),
  setPhase: (phase) => set({ phase }),
  setSecondsRemaining: (secs) => set({ secondsRemaining: secs }),
  setConnected: (v) => set({ isConnected: v }),
  addWindowResult: (slug, winner) =>
    set((s) => ({
      lastWindowResults: [{ slug, winner, ts: Date.now() }, ...s.lastWindowResults].slice(0, 50),
    })),
}));
