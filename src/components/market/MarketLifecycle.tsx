// PolyBTC — Market Lifecycle: countdown, phases, price display
"use client";

import { useMemo } from "react";
import { useMarketStore } from "@/store/market-store";
import { formatPrice, formatUSD } from "@/lib/utils";
import type { MarketWindow } from "@/lib/constants";

export function MarketLifecycle({ window: win }: { window: MarketWindow }) {
  const phase = useMarketStore((s) => s.phase);
  const secondsRemaining = useMarketStore((s) => s.secondsRemaining);
  const oraclePrice = useMarketStore((s) => s.oraclePrice);
  const openingPrice = useMarketStore((s) => s.openingPrice);
  const binancePrice = useMarketStore((s) => s.binancePrice);
  const lastTradePrices = useMarketStore((s) => s.lastTradePrices);

  const upPrice = lastTradePrices[win.upTokenId] ?? null;
  const downPrice = lastTradePrices[win.downTokenId] ?? null;

  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  const timeStr = `${mins}:${secs.toString().padStart(2, "0")}`;

  const isClosing = phase === "closing";
  const isResolved = phase === "resolved";
  const isActive = phase === "active";

  // Price to Beat: Chainlink oracle preferred, fallback to Binance
  const priceToBeat = oraclePrice ?? binancePrice;

  // Opening price captured at window start
  const openingRef = openingPrice ?? priceToBeat;

  // Determine direction if we have both prices
  const direction = priceToBeat && openingRef
    ? priceToBeat >= openingRef ? "up" : "down"
    : null;

  return (
    <div className={`px-4 py-3 border-b transition-colors ${isClosing ? "border-red-600/50 phase-closing bg-red-600/5" : "border-[#1e2025]"}`}>
      {/* Title */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="text-xs text-gray-500">5-Min BTC</div>
          <div className="text-sm font-medium truncate max-w-[200px]">{win.title}</div>
        </div>
        <div className={`text-right ${isClosing ? "animate-countdown text-red-400" : "text-gray-300"}`}>
          <div className="text-[10px] text-gray-500 uppercase">{phase === "pre-window" ? "Starts in" : isResolved ? "Resolved" : "Remaining"}</div>
          <div className={`text-xl font-mono font-bold tabular-nums ${isClosing ? "text-red-400" : ""}`}>
            {isResolved ? "Done" : timeStr}
          </div>
        </div>
      </div>

      {/* Price Row */}
      <div className="flex items-center justify-between text-sm">
        <div>
          <span className="text-[10px] text-gray-500">Opening Price</span>
          <div className="font-mono font-medium">{openingRef ? formatUSD(openingRef) : <span className="text-gray-600">—</span>}</div>
        </div>
        <div className="text-center">
          <span className="text-[10px] text-gray-500">Price to Beat</span>
          <div className="font-mono font-medium">{priceToBeat ? formatUSD(priceToBeat) : <span className="text-gray-600">—</span>}</div>
        </div>
        <div className="text-right">
          <span className="text-[10px] text-gray-500">Direction</span>
          <div className={`font-mono font-bold ${direction === "up" ? "text-[#22c55e]" : direction === "down" ? "text-[#ef4444]" : "text-gray-500"}`}>
            {direction ? direction.toUpperCase() : "—"}
          </div>
        </div>
      </div>

      {/* Token Prices */}
      {isActive && (
        <div className="flex items-center gap-3 mt-2 pt-2 border-t border-[#1e2025]">
          <div className="flex-1 text-center">
            <span className="text-[10px] text-gray-500">UP</span>
            <div className="font-mono text-sm font-bold text-[#22c55e]">{upPrice ? formatPrice(upPrice, 4) : "—"}</div>
          </div>
          <div className="text-[10px] text-gray-600">vs</div>
          <div className="flex-1 text-center">
            <span className="text-[10px] text-gray-500">DOWN</span>
            <div className="font-mono text-sm font-bold text-[#ef4444]">{downPrice ? formatPrice(downPrice, 4) : "—"}</div>
          </div>
        </div>
      )}

      {/* Resolved indicator */}
      {isResolved && direction && (
        <div className={`mt-2 py-1.5 rounded-lg text-center text-xs font-bold ${direction === "up" ? "bg-green-600/20 text-green-400" : "bg-red-600/20 text-red-400"}`}>
          {direction.toUpperCase()} WINS — Next window loading...
        </div>
      )}
    </div>
  );
}
