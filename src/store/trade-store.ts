// PolyBTC — Trade store (Zustand): positions, order history, pending orders
"use client";

import { create } from "zustand";
import type { Position, TradeOrder } from "@/lib/constants";

interface TradeStore {
  positions: Position[];
  orderHistory: TradeOrder[];
  pendingOrders: TradeOrder[];

  addPosition: (p: Position) => void;
  updatePosition: (id: string, updates: Partial<Position>) => void;
  removePosition: (id: string) => void;
  addOrder: (o: TradeOrder) => void;
  updateOrder: (id: string, updates: Partial<TradeOrder>) => void;
  removePendingOrder: (id: string) => void;
  clearHistory: () => void;
}

export const useTradeStore = create<TradeStore>((set) => ({
  positions: [],
  orderHistory: [],
  pendingOrders: [],

  addPosition: (p) => set((s) => ({ positions: [...s.positions, p] })),
  updatePosition: (id, updates) =>
    set((s) => ({
      positions: s.positions.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    })),
  removePosition: (id) =>
    set((s) => ({ positions: s.positions.filter((p) => p.id !== id) })),
  addOrder: (o) =>
    set((s) => ({
      pendingOrders: [...s.pendingOrders, o],
      orderHistory: [...s.orderHistory, o],
    })),
  updateOrder: (id, updates) =>
    set((s) => ({
      pendingOrders: s.pendingOrders.map((o) => (o.id === id ? { ...o, ...updates } : o)),
      orderHistory: s.orderHistory.map((o) => (o.id === id ? { ...o, ...updates } : o)),
    })),
  removePendingOrder: (id) =>
    set((s) => ({
      pendingOrders: s.pendingOrders.filter((o) => o.id !== id),
    })),
  clearHistory: () => set({ orderHistory: [], pendingOrders: [] }),
}));
