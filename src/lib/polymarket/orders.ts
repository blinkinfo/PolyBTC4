// PolyBTC — Order execution: FOK market orders, batch, cancel
"use client";

import { ClobClient, Side, OrderType } from "@polymarket/clob-client-v2";
import type { TradeOrder } from "../constants";

export interface PlaceOrderParams {
  tokenId: string;
  side: "BUY" | "SELL";
  amount: number;
  marketSlug: string;
}

/**
 * Place a single FOK market order.
 * FOK: entire order must fill immediately or it is cancelled.
 */
export async function placeFokMarketOrder(
  client: ClobClient,
  params: PlaceOrderParams
): Promise<{ success: boolean; orderId?: string; error?: string }> {
  try {
    const resp = await client.createAndPostMarketOrder(
      {
        tokenID: params.tokenId,
        amount: params.amount,
        side: params.side === "BUY" ? Side.BUY : Side.SELL,
        orderType: OrderType.FOK,
      },
      { tickSize: "0.01" },
      OrderType.FOK
    );

    if (resp?.orderID) {
      return { success: true, orderId: resp.orderID };
    }
    // Response may be the orderID string directly
    if (typeof resp === "string") {
      return { success: true, orderId: resp };
    }
    return { success: false, error: "Unknown error placing order" };
  } catch (e: any) {
    if (e.message?.includes("FOK_ORDER_NOT_FILLED")) {
      return { success: false, error: "Order could not be filled — market moved" };
    }
    return { success: false, error: e.message || "Order failed" };
  }
}

/**
 * Batch FOK: place Up + Down orders simultaneously.
 */
export async function placeBatchFokOrders(
  client: ClobClient,
  upTokenId: string,
  downTokenId: string,
  upAmount: number,
  downAmount: number,
  marketSlug: string
): Promise<{ up: { success: boolean; orderId?: string; error?: string }; down: { success: boolean; orderId?: string; error?: string } }> {
  const [upResult, downResult] = await Promise.all([
    upAmount > 0
      ? placeFokMarketOrder(client, { tokenId: upTokenId, side: "BUY", amount: upAmount, marketSlug })
      : Promise.resolve({ success: false, error: "Amount is zero" }),
    downAmount > 0
      ? placeFokMarketOrder(client, { tokenId: downTokenId, side: "BUY", amount: downAmount, marketSlug })
      : Promise.resolve({ success: false, error: "Amount is zero" }),
  ]);

  return { up: upResult, down: downResult };
}

/**
 * Cancel a single order by ID.
 */
export async function cancelOrder(client: ClobClient, orderId: string): Promise<boolean> {
  try {
    await client.cancelOrder({ orderID: orderId });
    return true;
  } catch {
    return false;
  }
}

/**
 * Cancel all open orders.
 */
export async function cancelAllOrders(client: ClobClient): Promise<boolean> {
  try {
    await client.cancelAll();
    return true;
  } catch {
    return false;
  }
}

/**
 * Cancel orders for a specific market token.
 */
export async function cancelOrdersByToken(client: ClobClient, tokenId: string): Promise<boolean> {
  try {
    await client.cancelOrders({ tokenID: tokenId } as any);
    return true;
  } catch {
    return false;
  }
}

/**
 * Create a new TradeOrder record from a placed order.
 */
export function createTradeOrder(
  id: string,
  params: PlaceOrderParams,
  timestamp: number = Date.now()
): TradeOrder {
  return {
    id,
    marketSlug: params.marketSlug,
    tokenId: params.tokenId,
    side: params.side,
    amount: params.amount,
    price: 0, // populated when fill comes in
    status: "pending",
    timestamp,
  };
}
