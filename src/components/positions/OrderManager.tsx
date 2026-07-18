// PolyBTC — Order Manager: view/cancel orders, order history
"use client";

import { useTradeStore } from "@/store/trade-store";
import { formatUSD, formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";

export function OrderManager() {
  const orderHistory = useTradeStore((s) => s.orderHistory);
  const pendingOrders = useTradeStore((s) => s.pendingOrders);
  const updateOrder = useTradeStore((s) => s.updateOrder);
  const removePendingOrder = useTradeStore((s) => s.removePendingOrder);

  const allOrders = [...orderHistory].sort((a, b) => b.timestamp - a.timestamp);

  const statusBadge = (status: string) => {
    switch (status) {
      case "confirmed": return <Badge variant="success">Filled</Badge>;
      case "rejected": return <Badge variant="danger">Rejected</Badge>;
      case "cancelled": return <Badge variant="warning">Cancelled</Badge>;
      case "pending": return <Badge variant="info">Pending</Badge>;
      default: return <Badge variant="neutral">{status}</Badge>;
    }
  };

  if (allOrders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <span className="text-4xl mb-3">📋</span>
        <span className="text-sm">No orders yet</span>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-300">Order History</h2>
        <span className="text-xs text-gray-500">{allOrders.length} orders</span>
      </div>

      {allOrders.map((order) => (
        <div
          key={order.id}
          className="p-3 bg-[#15171a] rounded-xl border border-[#1e2025] flex items-center justify-between"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-mono font-bold ${order.side === "BUY" ? "text-[#22c55e]" : "text-[#ef4444]"}`}>
                {order.side}
              </span>
              <span className="text-xs text-gray-500">{formatUSD(order.amount)}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-gray-600 font-mono">{order.id.slice(0, 8)}...</span>
              <span className="text-[10px] text-gray-600">{new Date(order.timestamp).toLocaleTimeString()}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-gray-400">{order.price > 0 ? formatPrice(order.price, 4) : "—"}</span>
            {statusBadge(order.status)}
          </div>
        </div>
      ))}
    </div>
  );
}
