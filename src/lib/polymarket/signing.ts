// PolyBTC — EIP-712 Signing & Authentication (Browser-compatible)
import { CLOB_REST_BASE } from "../constants";
import type { ApiCredentials } from "../constants";

async function fetchNonce(address: string): Promise<number> {
  const resp = await fetch(`${CLOB_REST_BASE}/auth/nonce?address=${address}`);
  const data = await resp.json();
  return data.nonce ?? 0;
}

/**
 * Derive L2 API credentials by signing an EIP-712 message.
 * Uses ethers.js Wallet for EIP-712 typed data signing (works in browser).
 */
export async function deriveApiCredentials(
  privateKey: string,
  signatureType: number
): Promise<ApiCredentials> {
  const { Wallet } = await import("ethers");

  const wallet = new Wallet(privateKey);
  const address = await wallet.getAddress();

  const timestamp = Math.floor(Date.now() / 1000);
  const nonce = await fetchNonce(address);

  const domain = {
    name: "ClobAuthDomain",
    version: "1",
    chainId: 137,
    verifyingContract: "0x0000000000000000000000000000000000000000",
  };

  const types = {
    ClobAuth: [
      { name: "address", type: "address" },
      { name: "timestamp", type: "string" },
      { name: "nonce", type: "uint256" },
      { name: "message", type: "string" },
    ],
  };

  const value = {
    address,
    timestamp: timestamp.toString(),
    nonce,
    message: "This message attests that I control the given wallet",
  };

  const sig = await wallet.signTypedData(domain, types, value);

  const resp = await fetch(`${CLOB_REST_BASE}/auth/api-key`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      address,
      timestamp: timestamp.toString(),
      nonce: nonce.toString(),
      message: "This message attests that I control the given wallet",
      signature: sig,
      signatureType,
    }),
  });

  if (!resp.ok) {
    throw new Error(`Failed to derive API credentials: ${resp.status}`);
  }

  const data = await resp.json();
  return {
    key: data.apiKey,
    secret: data.apiSecret,
    passphrase: data.apiPassphrase,
  };
}

/**
 * Generate L2 HMAC-SHA256 headers (browser-compatible via Web Crypto).
 * In production, the CLOB client SDK handles this internally;
 * this is provided for direct REST API access if needed.
 */
export async function generateL2Headers(
  method: string,
  path: string,
  body: string,
  creds: ApiCredentials
): Promise<Record<string, string>> {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const message = timestamp + method + path + body;

  const enc = new TextEncoder();
  const keyData = enc.encode(creds.secret);
  const msgData = enc.encode(message);

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const sig = await crypto.subtle.sign("HMAC", cryptoKey, msgData);
  const signature = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return {
    POLY_ADDRESS: creds.key,
    POLY_SIGNATURE: signature,
    POLY_TIMESTAMP: timestamp,
    POLY_API_KEY: creds.key,
    POLY_PASSPHRASE: creds.passphrase,
  };
}
