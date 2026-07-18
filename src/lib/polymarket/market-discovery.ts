// PolyBTC — Market Discovery (Gamma API + slug building)
import { GAMMA_API_BASE } from "../constants";
import type { MarketWindow } from "../constants";

interface GammaEventResult {
  events: GammaEvent[];
}

interface GammaEvent {
  id: string;
  slug: string;
  title: string;
  startDate: string;
  endDate: string;
  markets: GammaMarket[];
  volume: number;
  liquidity: number;
  active: boolean;
  closed: boolean;
  archived: boolean;
  new: boolean;
}

interface GammaMarket {
  id: string;
  conditionId: string;
  clobTokenIds: string[];
  outcomes: string[];
}

export async function fetchMarketBySlug(slug: string): Promise<MarketWindow | null> {
  try {
    const resp = await fetch(`${GAMMA_API_BASE}/events?slug=${slug}`);
    const data: GammaEventResult = await resp.json();
    const event = data.events?.[0];
    if (!event) return null;

    const market = event.markets[0];
    if (!market) return null;

    const outcomes = market.outcomes.slice(0, 2);
    return {
      slug: event.slug,
      title: event.title,
      startTimestamp: Date.parse(event.startDate) / 1000,
      endTimestamp: Date.parse(event.endDate) / 1000,
      conditionId: market.conditionId,
      upTokenId: outcomes[0] === "Up" ? market.clobTokenIds[0] : market.clobTokenIds[1],
      downTokenId: outcomes[0] === "Up" ? market.clobTokenIds[1] : market.clobTokenIds[0],
      openingPrice: null,
      finalPrice: null,
      phase: "pre-window",
      resolved: event.closed,
      winner: null,
    };
  } catch {
    return null;
  }
}

export async function discoverCurrentWindow(): Promise<MarketWindow | null> {
  const slugs = [];
  const base = Math.floor(Date.now() / 1000 / 300) * 300;
  // try current + next 2 windows, pick the first active one
  for (let i = -2; i <= 2; i++) {
    slugs.push(`btc-updown-5m-${base + i * 300}`);
  }

  for (const slug of slugs) {
    const window = await fetchMarketBySlug(slug);
    if (window) return window;
  }
  return null;
}
