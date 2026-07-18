// PolyBTC — Paper Trading Engine: simulated order book + matching
import type { PriceLevel, OrderBookState, TradeOrder, PaperFill, Position } from "../constants";

// In-memory paper state
interface PaperState {
  balance: number; // USDC
  positions: Position[];
  orderBook: OrderBookState;
  fills: PaperFill[];
  orders: TradeOrder[];
  nextId: number;
}

let state: PaperState = {
  balance: 1000, // start with $1,000 paper USDC
  positions: [],
  orderBook: { bids: [], asks: [], lastUpdate: Date.now() },
  fills: [],
  orders: [],
  nextId: 1,
};

const genId = () => `paper-${state.nextId++}`;

export function resetPaperState(initialBalance: number = 1000): void {
  state = {
    balance: initialBalance,
    positions: [],
    orderBook: { bids: [], asks: [], lastUpdate: Date.now() },
    fills: [],
    orders: [],
    nextId: 1,
  };
}

export function seedOrderBook(bids: PriceLevel[], asks: PriceLevel[]): void {
  state.orderBook = {
    bids: [...bids],
    asks: [...asks],
    lastUpdate: Date.now(),
  };
}

/** Simulate a market price from the best bid/ask midpoint. */
export function getMarketPrice(): number {
  const bestBid = state.orderBook.bids[0];
  const bestAsk = state.orderBook.asks[0];
  if (bestBid && bestAsk) {
    return (parseFloat(bestBid.price) + parseFloat(bestAsk.price)) / 2;
  }
  return 0.5;
}

/** Place a simulated FOK market order. Returns fill price or null if unfillable. */
export function placePaperOrder(
  side: "BUY" | "SELL",
  amount: number,
  tokenId: string,
  marketSlug: string
): { success: boolean; orderId?: string; fills?: PaperFill[]; error?: string } {
  const orderId = genId();
  const order: TradeOrder = {
    id: orderId,
    marketSlug,
    tokenId,
    side,
    amount,
    price: 0,
    status: "pending",
    timestamp: Date.now(),
  };
  state.orders.push(order);

  // Simulate: always fill at best ask/bid with 0-2% slippage
  const sideLabel = tokenId.includes("down") ? "down" : "up";
  const marketPrice = getMarketPrice();
  const slippage = 0.99 + Math.random() * 0.02; // 0.99-1.01
  const fillPrice = side === "BUY" ? marketPrice * (1.01 + Math.random() * 0.01) : marketPrice * 0.99;

  const totalCost = side === "BUY" ? amount : amount * fillPrice;

  if (side === "BUY" && totalCost > state.balance) {
    order.status = "rejected";
    order.error = "Insufficient paper balance";
    return { success: false, orderId, error: "Insufficient paper balance" };
  }

  // Execute fill
  const fill: PaperFill = {
    id: genId(),
    orderId,
    side,
    price: fillPrice,
    size: side === "BUY" ? amount / fillPrice : amount,
    timestamp: Date.now(),
  };

  state.fills.push(fill);

  // Update balance
  if (side === "BUY") {
    state.balance -= totalCost;
  } else {
    state.balance += amount * fillPrice;
  }

  // Update position
  const existingPos = state.positions.find(
    (p) => p.marketSlug === marketSlug && p.side === sideLabel
  );

  if (existingPos) {
    const totalSize = existingPos.size + fill.size;
    const totalCostBasis = existingPos.avgEntryPrice * existingPos.size + fillPrice * fill.size;
    existingPos.size = totalSize;
    existingPos.avgEntryPrice = totalCostBasis / totalSize;
    existingPos.currentPrice = marketPrice;
    existingPos.unrealizedPnl = totalSize * (marketPrice - existingPos.avgEntryPrice);
  } else {
    state.positions.push({
      id: genId(),
      tokenId,
      side: sideLabel,
      size: fill.size,
      avgEntryPrice: fillPrice,
      currentPrice: marketPrice,
      unrealizedPnl: 0,
      marketSlug,
      timestamp: Date.now(),
    });
  }

  order.status = "confirmed";
  order.price = fillPrice;

  return { success: true, orderId, fills: [{ ...fill }] };
}

/** Cancel a paper order (only pending orders). */
export function cancelPaperOrder(orderId: string): boolean {
  const order = state.orders.find((o) => o.id === orderId);
  if (order && order.status === "pending") {
    order.status = "cancelled";
    return true;
  }
  return false;
}

/** Close a paper position. */
export function closePaperPosition(positionId: string): boolean {
  const pos = state.positions.find((p) => p.id === positionId);
  if (!pos) return false;

  const marketPrice = getMarketPrice();
  state.balance += pos.size * marketPrice;
  state.positions = state.positions.filter((p) => p.id !== positionId);
  return true;
}

export function getPaperBalance(): number {
  return state.balance;
}

export function getPaperPositions(): Position[] {
  return [...state.positions];
}

export function getPaperFills(): PaperFill[] {
  return [...state.fills];
}

export function getPaperOrders(): TradeOrder[] {
  return [...state.orders];
}

/** Simulate random price movement for the paper order book. */
export function tickPaperPrices(): void {
  const bid = parseFloat(state.orderBook.bids[0]?.price ?? "0.49");
  const ask = parseFloat(state.orderBook.asks[0]?.price ?? "0.51");
  const mid = (bid + ask) / 2;
  const delta = (Math.random() - 0.5) * 0.02 * mid;

  const newBid = (mid + delta - 0.005).toFixed(4);
  const newAsk = (mid + delta + 0.005).toFixed(4);

  state.orderBook.bids = [{ price: newBid, size: "100" }];
  state.orderBook.asks = [{ price: newAsk, size: "100" }];
  state.orderBook.lastUpdate = Date.now();

  // Update position prices
  const marketPrice = (parseFloat(newBid) + parseFloat(newAsk)) / 2;
  for (const pos of state.positions) {
    pos.currentPrice = marketPrice;
    pos.unrealizedPnl = pos.size * (marketPrice - pos.avgEntryPrice);
  }
}
