// PolyBTC — Positions List: open positions, P&L, one-tap close
"use client";

import { useTradeStore } from "@/store/trade-store";
import { formatUSD, formatPnl } from "@/lib/utils";
import { closePaperPosition } from "@/lib/paper/paper-engine";
import { useWalletStore } from "@/store/wallet-store";
import { Badge } from "@/components/ui/Badge";
import { PositionSkeleton } from "@/components/ui/Skeleton";

export function PositionsList() {
  const positions = useTradeStore((s) => s.positions);
  const removePosition = useTradeStore((s) => s.removePosition);
  const isPaperMode = useWalletStore((s) => s.isPaperMode);

  if (positions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <span className="text-4xl mb-3">📊</span>
        <span className="text-sm">No open positions</span>
        <span className="text-xs text-gray-600 mt-1">Place a trade to get started</span>
      </div>
    );
  }

  const handleClose = (id: string) => {
    if (isPaperMode) {
      closePaperPosition(id);
    }
    removePosition(id);
  };

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-300">Open Positions</h2>
        <span className="text-xs text-gray-500">{positions.length} active</span>
      </div>

      {positions.map((pos) => (
        <div
          key={pos.id}
          className="p-4 bg-[#15171a] rounded-xl border border-[#1e2025] space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant={pos.side === "up" ? "success" : "danger"}>
                {pos.side.toUpperCase()}
              </Badge>
              <span className="text-xs text-gray-500 font-mono">
                {pos.marketSlug.slice(-8)}
              </span>
            </div>
            <span className={`text-sm font-mono font-bold ${pos.unrealizedPnl >= 0 ? "text-[#22c55e]" : "text-[#ef4444]"}`}>
              {formatPnl(pos.unrealizedPnl)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-gray-500">Size</span>
              <div className="font-mono font-medium">{pos.size.toFixed(2)}</div>
            </div>
            <div>
              <span className="text-gray-500">Avg Entry</span>
              <div className="font-mono font-medium">{formatUSD(pos.avgEntryPrice)}</div>
            </div>
            <div>
              <span className="text-gray-500">Current Price</span>
              <div className="font-mono font-medium">{formatUSD(pos.currentPrice)}</div>
            </div>
            <div>
              <span className="text-gray-500">Value</span>
              <div className="font-mono font-medium">{formatUSD(pos.size * pos.currentPrice)}</div>
            </div>
          </div>

          <button
            onClick={() => handleClose(pos.id)}
            className="w-full py-2 rounded-lg bg-red-600/10 text-red-400 hover:bg-red-600/20 text-xs font-medium transition-colors"
          >
            Close Position
          </button>
        </div>
      ))}
    </div>
  );
}
