// PolyBTC — Wallet store (Zustand): key, auth, balance, paper mode
"use client";

import { create } from "zustand";
import type { ApiCredentials, SignatureType } from "@/lib/constants";

interface WalletStore {
  privateKeyEncrypted: string | null;
  address: string | null;
  apiCreds: ApiCredentials | null;
  signatureType: SignatureType;
  funderAddress: string | null;
  isPaperMode: boolean;
  balance: number;
  isUnlocked: boolean;

  setKey: (encrypted: string, address: string) => void;
  setApiCreds: (creds: ApiCredentials) => void;
  setSignatureType: (t: SignatureType) => void;
  setFunderAddress: (addr: string) => void;
  togglePaperMode: () => void;
  setBalance: (bal: number) => void;
  setUnlocked: (v: boolean) => void;
  clearWallet: () => void;
}

export const useWalletStore = create<WalletStore>((set) => ({
  privateKeyEncrypted: null,
  address: null,
  apiCreds: null,
  signatureType: 3 as SignatureType,
  funderAddress: null,
  isPaperMode: true, // start in paper mode by default
  balance: 1000,
  isUnlocked: false,

  setKey: (encrypted, address) => set({ privateKeyEncrypted: encrypted, address }),
  setApiCreds: (creds) => set({ apiCreds: creds }),
  setSignatureType: (t) => set({ signatureType: t }),
  setFunderAddress: (addr) => set({ funderAddress: addr }),
  togglePaperMode: () => set((s) => ({ isPaperMode: !s.isPaperMode })),
  setBalance: (bal) => set({ balance: bal }),
  setUnlocked: (v) => set({ isUnlocked: v }),
  clearWallet: () =>
    set({
      privateKeyEncrypted: null,
      address: null,
      apiCreds: null,
      funderAddress: null,
      isUnlocked: false,
    }),
}));
