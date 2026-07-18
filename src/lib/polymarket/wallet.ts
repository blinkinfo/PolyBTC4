// PolyBTC — Wallet: CREATE2 derivation, signature types, deposit wallet flow
import type { SignatureType } from "../constants";

const DEPOSIT_WALLET_FACTORY = "0x00000000000Fb5C9ADea0298D729A0CB3823Cc07";

/**
 * Derive EOA address from private key using viem.
 */
export async function deriveEOAAddress(privateKey: string): Promise<string> {
  const { createWalletClient, http } = await import("viem");
  const { privateKeyToAccount } = await import("viem/accounts");
  const { polygon } = await import("viem/chains");

  const account = privateKeyToAccount(privateKey as `0x${string}`);
  return account.address;
}

/**
 * Compute CREATE2 deposit wallet address.
 * Uses the deterministic formula: keccak256(0xff + factory + salt + initCodeHash)
 * Salt = keccak256(owner address padded to 32 bytes)
 */
export async function deriveDepositWalletAddress(ownerAddress: string): Promise<string> {
  const { keccak256, encodePacked, getAddress, isAddress, concat, pad } = await import("viem");

  const factory = getAddress(DEPOSIT_WALLET_FACTORY);

  // Salt is keccak256 of padded owner address
  const salt = keccak256(
    encodePacked(["bytes32"], [pad(ownerAddress as `0x${string}`, { size: 32 })])
  );

  // initCodeHash for EIP-1167 minimal proxy
  const initCodeHash = "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc";

  const create2Input = concat(["0xff", factory, salt, initCodeHash]);
  const address = `0x${keccak256(create2Input).slice(26)}`;

  return getAddress(address);
}

/**
 * Derive the funder address based on signature type.
 */
export async function deriveFunder(
  privateKey: string,
  signatureType: SignatureType
): Promise<{ signer: string; funder: string }> {
  const signer = await deriveEOAAddress(privateKey);

  switch (signatureType) {
    case 0: // EOA
      return { signer, funder: signer };
    case 3: // POLY_1271
      const depositAddr = await deriveDepositWalletAddress(signer);
      return { signer, funder: depositAddr };
    case 1: // POLY_PROXY — funder is proxy address, needs manual input
    case 2: // GNOSIS_SAFE — funder is safe address, needs manual input
    default:
      return { signer, funder: signer }; // caller must override
  }
}

/**
 * Check USDC token allowance for EOA wallets.
 */
export async function checkTokenAllowance(
  owner: string
): Promise<{ allowed: boolean; allowance: string }> {
  try {
    // USDC on Polygon: 0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174
    const resp = await fetch(
      `https://clob.polymarket.com/balance-allowance?asset_type=COLLATERAL&token_id=`
    );
    const data = await resp.json();
    return { allowed: data.balance > 0 || data.allowance > 0, allowance: data.allowance ?? "0" };
  } catch {
    return { allowed: false, allowance: "0" };
  }
}

export function validatePrivateKey(key: string): boolean {
  // Must be 64 hex chars or 0x + 64 hex chars
  const clean = key.replace("0x", "");
  return /^[a-fA-F0-9]{64}$/.test(clean);
}
