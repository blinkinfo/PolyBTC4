// PolyBTC — UI store (Zustand): theme, modals, toasts, active tab
"use client";

import { create } from "zustand";

interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

interface UIStore {
  theme: "dark";
  activeTab: "trade" | "positions" | "history" | "settings";
  showWalletModal: boolean;
  showConfirmationModal: boolean;
  confirmationData: any | null;
  toasts: Toast[];

  setActiveTab: (tab: "trade" | "positions" | "history" | "settings") => void;
  setShowWalletModal: (v: boolean) => void;
  setShowConfirmation: (v: boolean, data?: any) => void;
  addToast: (message: string, type?: "success" | "error" | "info") => void;
  removeToast: (id: string) => void;
}

export const useUIStore = create<UIStore>((set) => ({
  theme: "dark",
  activeTab: "trade",
  showWalletModal: false,
  showConfirmationModal: false,
  confirmationData: null,
  toasts: [],

  setActiveTab: (tab) => set({ activeTab: tab }),
  setShowWalletModal: (v) => set({ showWalletModal: v }),
  setShowConfirmation: (v, data) =>
    set({ showConfirmationModal: v, confirmationData: data ?? null }),
  addToast: (message, type = "info") =>
    set((s) => ({
      toasts: [...s.toasts, { id: Math.random().toString(36).slice(2), message, type }],
    })),
  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
