"use client";

import { useState, useEffect, useCallback } from "react";
import { useWalletStore } from "@/store/wallet-store";
import { useMarketStore } from "@/store/market-store";
import { useUIStore } from "@/store/ui-store";
import { ToastContainer } from "@/components/ui/Toast";
import { MarketSkeleton } from "@/components/ui/Skeleton";
import { WalletConnect } from "@/components/wallet/WalletConnect";
import { MarketLifecycle } from "@/components/market/MarketLifecycle";
import { TradePanel } from "@/components/trading/TradePanel";
import { PositionsList } from "@/components/positions/PositionsList";
import { OrderManager } from "@/components/positions/OrderManager";
import { getPhaseForWindow, secondsRemaining, getWindowStart } from "@/lib/utils";
import { discoverCurrentWindow } from "@/lib/polymarket/market-discovery";
import { tickPaperPrices } from "@/lib/paper/paper-engine";

export default function Home() {
  const isPaperMode = useWalletStore((s) => s.isPaperMode);
  const isUnlocked = useWalletStore((s) => s.isUnlocked);
  const activeTab = useUIStore((s) => s.activeTab);
  const setActiveTab = useUIStore((s) => s.setActiveTab);
  const setShowWalletModal = useUIStore((s) => s.setShowWalletModal);

  const currentWindow = useMarketStore((s) => s.currentWindow);
  const setCurrentWindow = useMarketStore((s) => s.setCurrentWindow);
  const setPhase = useMarketStore((s) => s.setPhase);
  const setSecondsRemaining = useMarketStore((s) => s.setSecondsRemaining);
  const setConnected = useMarketStore((s) => s.setConnected);

  const [loading, setLoading] = useState(true);

  // Discover current window on mount
  useEffect(() => {
    async function init() {
      try {
        const win = await discoverCurrentWindow();
        if (win) {
          setCurrentWindow(win);
          setConnected(true);
        }
      } catch {} finally {
        setLoading(false);
      }
    }
    init();
  }, [setCurrentWindow, setConnected]);

  // Market lifecycle tick: update phase + countdown every second
  useEffect(() => {
    if (!currentWindow) return;
    const interval = setInterval(() => {
      const now = Date.now();
      const ws = currentWindow.startTimestamp;
      setPhase(getPhaseForWindow(ws, now));
      setSecondsRemaining(secondsRemaining(ws, now));

      // Paper tick
      if (isPaperMode) tickPaperPrices();
    }, 1000);
    return () => clearInterval(interval);
  }, [currentWindow, setPhase, setSecondsRemaining, isPaperMode]);

  // Auto-navigate to next window when current resolves
  useEffect(() => {
    if (!currentWindow) return;
    const resolved = currentWindow.resolved;
    const phase = getPhaseForWindow(currentWindow.startTimestamp);
    if (phase === "resolved" && !resolved) {
      // Discover next window
      const nextSlug = `btc-updown-5m-${getWindowStart() + 300}`;
      import("@/lib/polymarket/market-discovery").then((m) => {
        m.fetchMarketBySlug(nextSlug).then((win) => {
          if (win) setCurrentWindow(win);
        });
      });
    }
  }, [currentWindow, setCurrentWindow]);

  const tabs = [
    { key: "trade" as const, label: "Trade", icon: "⚡" },
    { key: "positions" as const, label: "Positions", icon: "📊" },
    { key: "history" as const, label: "Orders", icon: "📋" },
    { key: "settings" as const, label: "Settings", icon: "⚙" },
  ];

  if (loading) return <MarketSkeleton />;

  return (
    <div className="flex flex-col h-[100dvh] max-w-md mx-auto">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-[#1e2025] shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold tracking-tight">PolyBTC</span>
          <span className="fok-badge">FOK</span>
        </div>
        <div className="flex items-center gap-2">
          {isPaperMode && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-yellow-600/20 text-yellow-400 font-medium">
              PAPER
            </span>
          )}
          {!isUnlocked && (
            <button
              onClick={() => setShowWalletModal(true)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#165DFC] hover:bg-[#165DFC]/80 transition-colors"
            >
              Connect
            </button>
          )}
        </div>
      </header>

      {/* Market Lifecycle Bar */}
      {currentWindow && <MarketLifecycle window={currentWindow} />}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto scrollbar-hide">
        {activeTab === "trade" && <TradePanel />}
        {activeTab === "positions" && <PositionsList />}
        {activeTab === "history" && <OrderManager />}
        {activeTab === "settings" && (
          <div className="p-4 space-y-4">
            <WalletConnect />
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="flex items-center justify-around py-2 border-t border-[#1e2025] bg-[#0a0b0d] safe-bottom shrink-0">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg transition-colors ${
              activeTab === tab.key ? "text-[#165DFC]" : "text-gray-500"
            }`}
          >
            <span className="text-lg">{tab.icon}</span>
            <span className="text-[10px] font-medium">{tab.label}</span>
          </button>
        ))}
      </nav>

      {/* Modals */}
      <WalletConnect isModal />

      <ToastContainer />
    </div>
  );
}
