// PolyBTC — Polymarket CLOB Client wrapper
"use client";

import { ClobClient } from "@polymarket/clob-client-v2";
import { CLOB_REST_BASE, CHAIN_ID, type ApiCredentials, type SignatureType } from "../constants";

let clientInstance: ClobClient | null = null;

function createSigner(privateKey: string) {
  // In browser, use viem's WalletClient if available, or a minimal signer
  // The CLOB client expects a signer with getAddress() and signTypedData()
  // We return the key directly — the client's factory handles the rest
  return privateKey as unknown as any;
}

export function getClobClient(
  privateKey: string,
  creds: ApiCredentials,
  signatureType: SignatureType,
  funder: string
): ClobClient {
  if (!clientInstance) {
    const signer = createSigner(privateKey);
    clientInstance = new ClobClient({
      host: CLOB_REST_BASE,
      chain: CHAIN_ID,
      signer,
      creds: {
        key: creds.key,
        secret: creds.secret,
        passphrase: creds.passphrase,
      },
      signatureType,
      funderAddress: funder,
    });
  }
  return clientInstance;
}

export function resetClobClient(): void {
  clientInstance = null;
}

export function getExistingClient(): ClobClient | null {
  return clientInstance;
}
