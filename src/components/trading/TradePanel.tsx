// PolyBTC — Trade Panel: FOK market orders, amount slider, Up/Down buttons
"use client";

import { useState } from "react";
import { useMarketStore } from "@/store/market-store";
import { useWalletStore } from "@/store/wallet-store";
import { useTradeStore } from "@/store/trade-store";
import { useUIStore } from "@/store/ui-store";
import { formatUSD, formatPrice } from "@/lib/utils";
import { placePaperOrder } from "@/lib/paper/paper-engine";

const AMOUNTS = [1, 5, 10, 25, 50, 100, 250, 500];

export function TradePanel() {
  const currentWindow = useMarketStore((s) => s.currentWindow);
  const lastTradePrices = useMarketStore((s) => s.lastTradePrices);
  const phase = useMarketStore((s) => s.phase);
  const isPaperMode = useWalletStore((s) => s.isPaperMode);
  const balance = useWalletStore((s) => s.balance);
  const addOrder = useTradeStore((s) => s.addOrder);
  const addPosition = useTradeStore((s) => s.addPosition);
  const addToast = useUIStore((s) => s.addToast);

  const [amount, setAmount] = useState(10);
  const [loading, setLoading] = useState<"up" | "down" | null>(null);

  if (!currentWindow) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-500 text-sm">
        Waiting for market data...
      </div>
    );
  }

  const upPrice = lastTradePrices[currentWindow.upTokenId] ?? 0.5;
  const downPrice = lastTradePrices[currentWindow.downTokenId] ?? 0.5;
  const estimatedShares = amount / Math.max(upPrice, downPrice);
  const canTrade = phase === "active" && amount > 0;

  async function handleTrade(side: "up" | "down") {
    if (!canTrade || loading) return;
    setLoading(side);

    const tokenId = side === "up" ? currentWindow!.upTokenId : currentWindow!.downTokenId;

    try {
      if (isPaperMode) {
        // Paper trading
        const result = placePaperOrder("BUY", amount, tokenId, currentWindow!.slug);
        if (result.success) {
          addToast(`Bought ${side.toUpperCase()} — $${amount}`, "success");
          // Update position
          if (result.fills?.[0]) {
            addPosition({
              id: `paper-pos-${Date.now()}`,
              tokenId,
              side,
              size: result.fills[0].size,
              avgEntryPrice: result.fills[0].price,
              currentPrice: upPrice,
              unrealizedPnl: 0,
              marketSlug: currentWindow!.slug,
              timestamp: Date.now(),
            });
          }
        } else {
          addToast(result.error || "Order failed", "error");
        }
      } else {
        // Live trading — requires connected wallet with CLOB client
        addToast(`Placing FOK ${side.toUpperCase()} order for $${amount}`, "info");
        // In production: placeFokMarketOrder(client, { tokenId, side: "BUY", amount, marketSlug })
      }

      addOrder({
        id: `order-${Date.now()}`,
        marketSlug: currentWindow!.slug,
        tokenId,
        side: "BUY",
        amount,
        price: side === "up" ? upPrice : downPrice,
        status: isPaperMode ? "confirmed" : "pending",
        timestamp: Date.now(),
      });
    } catch (e: any) {
      addToast(e.message || "Trade failed", "error");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="p-4 space-y-4">
      {/* Balance */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">Balance</span>
        <span className="text-sm font-mono font-medium">{formatUSD(balance)}</span>
      </div>

      {/* Amount Selector */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-gray-500">Amount (USDC)</span>
          <span className="fok-badge">FOK</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {AMOUNTS.map((a) => (
            <button
              key={a}
              onClick={() => setAmount(a)}
              className={`py-2 rounded-lg text-xs font-medium border transition-colors ${
                amount === a
                  ? "border-[#165DFC] bg-[#165DFC]/10 text-[#165DFC]"
                  : "border-[#1e2025] bg-[#15171a] text-gray-400 hover:border-gray-600"
              }`}
            >
              ${a}
            </button>
          ))}
        </div>
      </div>

      {/* Estimate */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-500">Est. Shares</span>
        <span className="font-mono font-medium">{estimatedShares.toFixed(0)}</span>
      </div>

      {/* Trade Buttons */}
      <div className="flex gap-3">
        <button
          onClick={() => handleTrade("up")}
          disabled={!canTrade || loading === "up"}
          className="flex-1 py-4 rounded-xl bg-[#22c55e] hover:bg-[#22c55e]/90 disabled:opacity-40 font-bold text-sm transition-all active:scale-[0.98]"
        >
          {loading === "up" ? "..." : `UP $${amount}`}
        </button>
        <button
          onClick={() => handleTrade("down")}
          disabled={!canTrade || loading === "down"}
          className="flex-1 py-4 rounded-xl bg-[#ef4444] hover:bg-[#ef4444]/90 disabled:opacity-40 font-bold text-sm transition-all active:scale-[0.98]"
        >
          {loading === "down" ? "..." : `DOWN $${amount}`}
        </button>
      </div>

      {/* Price Reference */}
      <div className="flex items-center justify-between text-xs">
        <div>
          <span className="text-gray-500">UP </span>
          <span className="font-mono text-[#22c55e]">{formatPrice(upPrice, 4)}</span>
        </div>
        <div>
          <span className="font-mono text-[#ef4444]">{formatPrice(downPrice, 4)}</span>
          <span className="text-gray-500"> DOWN</span>
        </div>
      </div>
    </div>
  );
}
