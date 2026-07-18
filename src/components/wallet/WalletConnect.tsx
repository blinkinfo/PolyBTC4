// PolyBTC — Wallet Connect: key input, sig type selector, encrypted storage
"use client";

import { useState } from "react";
import { useWalletStore } from "@/store/wallet-store";
import { useUIStore } from "@/store/ui-store";
import { validatePrivateKey } from "@/lib/polymarket/wallet";
import { encryptPrivateKey, storeEncryptedKey } from "@/lib/storage/secure-store";
import { deriveEOAAddress, deriveFunder } from "@/lib/polymarket/wallet";
import type { SignatureType } from "@/lib/constants";
import { SIG_TYPE_LABELS } from "@/lib/constants";

export function WalletConnect({ isModal = false }: { isModal?: boolean }) {
  const showModal = useUIStore((s) => s.showWalletModal);
  const setShowWalletModal = useUIStore((s) => s.setShowWalletModal);
  const addToast = useUIStore((s) => s.addToast);

  const isPaperMode = useWalletStore((s) => s.isPaperMode);
  const togglePaperMode = useWalletStore((s) => s.togglePaperMode);
  const setKey = useWalletStore((s) => s.setKey);
  const setApiCreds = useWalletStore((s) => s.setApiCreds);
  const setSignatureType = useWalletStore((s) => s.setSignatureType);
  const setFunderAddress = useWalletStore((s) => s.setFunderAddress);
  const setUnlocked = useWalletStore((s) => s.setUnlocked);
  const clearWallet = useWalletStore((s) => s.clearWallet);
  const address = useWalletStore((s) => s.address);
  const isUnlocked = useWalletStore((s) => s.isUnlocked);
  const sigType = useWalletStore((s) => s.signatureType);
  const funderAddress = useWalletStore((s) => s.funderAddress);

  const [privateKey, setPrivateKey] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"input" | "password" | "type">("input");
  const [loading, setLoading] = useState(false);
  const [overrideFunder, setOverrideFunder] = useState("");

  async function handleSubmitKey() {
    const clean = privateKey.trim().replace("0x", "");
    if (!validatePrivateKey(clean)) {
      addToast("Invalid private key — must be 64 hex characters", "error");
      return;
    }
    setPrivateKey("0x" + clean);
    setStep("password");
  }

  async function handleSetPassword() {
    if (password.length < 8) {
      addToast("Password must be at least 8 characters", "error");
      return;
    }
    setStep("type");
  }

  async function handleFinalize() {
    setLoading(true);
    try {
      // Encrypt and store
      const encrypted = await encryptPrivateKey(privateKey, password);
      const addr = await deriveEOAAddress(privateKey);

      // Derive funder based on sig type
      const { funder } = await deriveFunder(privateKey, sigType as SignatureType);
      const finalFunder = overrideFunder || funder;

      await storeEncryptedKey("primary", encrypted);
      setKey(encrypted, addr);
      setSignatureType(sigType as SignatureType);
      setFunderAddress(finalFunder);
      setUnlocked(true);
      addToast("Wallet connected successfully", "success");
      setShowWalletModal(false);
      resetForm();
    } catch (e: any) {
      addToast(e.message || "Failed to connect wallet", "error");
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setStep("input");
    setPrivateKey("");
    setPassword("");
    setOverrideFunder("");
  }

  if (isModal && !showModal) return null;

  const content = (
    <div className="space-y-4">
      {/* Paper Mode Toggle */}
      <div className="flex items-center justify-between p-3 bg-[#15171a] rounded-xl">
        <div>
          <div className="font-medium text-sm">Paper Trading</div>
          <div className="text-xs text-gray-500">Simulated trading with fake money</div>
        </div>
        <button
          onClick={togglePaperMode}
          className={`relative w-11 h-6 rounded-full transition-colors ${
            isPaperMode ? "bg-[#165DFC]" : "bg-gray-700"
          }`}
        >
          <span
            className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
              isPaperMode ? "left-[22px]" : "left-[2px]"
            }`}
          />
        </button>
      </div>

      {!isUnlocked ? (
        <>
          {step === "input" && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Private Key</label>
                <input
                  type="password"
                  value={privateKey}
                  onChange={(e) => setPrivateKey(e.target.value)}
                  placeholder="0x... or raw hex"
                  className="w-full px-3 py-2 bg-[#1a1d23] border border-[#1e2025] rounded-lg text-sm font-mono focus:outline-none focus:border-[#165DFC]"
                />
                <p className="text-[10px] text-gray-500 mt-1">
                  Never transmitted. Encrypted locally with AES-256-GCM.
                </p>
              </div>
              <button
                onClick={handleSubmitKey}
                disabled={!privateKey}
                className="w-full py-2.5 rounded-lg bg-[#165DFC] hover:bg-[#165DFC]/80 disabled:opacity-50 font-medium text-sm transition-colors"
              >
                Continue
              </button>
            </>
          )}

          {step === "password" && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Encryption Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="w-full px-3 py-2 bg-[#1a1d23] border border-[#1e2025] rounded-lg text-sm focus:outline-none focus:border-[#165DFC]"
                />
                <p className="text-[10px] text-gray-500 mt-1">
                  This password encrypts your key. You will need it to unlock.
                </p>
              </div>
              <button
                onClick={handleSetPassword}
                disabled={password.length < 8}
                className="w-full py-2.5 rounded-lg bg-[#165DFC] hover:bg-[#165DFC]/80 disabled:opacity-50 font-medium text-sm transition-colors"
              >
                Set Password
              </button>
            </>
          )}

          {step === "type" && (
            <>
              <div>
                <label className="block text-sm font-medium mb-2">Signature Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.entries(SIG_TYPE_LABELS) as [string, string][]).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setSignatureType(parseInt(id) as SignatureType)}
                      className={`p-2 rounded-lg text-xs font-medium border transition-colors ${
                        sigType === parseInt(id)
                          ? "border-[#165DFC] bg-[#165DFC]/10 text-[#165DFC]"
                          : "border-[#1e2025] bg-[#15171a] text-gray-400"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {(sigType === 1 || sigType === 2) && (
                <div>
                  <label className="block text-sm font-medium mb-1">Funder Address (Override)</label>
                  <input
                    type="text"
                    value={overrideFunder}
                    onChange={(e) => setOverrideFunder(e.target.value)}
                    placeholder="0x..."
                    className="w-full px-3 py-2 bg-[#1a1d23] border border-[#1e2025] rounded-lg text-sm font-mono focus:outline-none focus:border-[#165DFC]"
                  />
                </div>
              )}
              <button
                onClick={handleFinalize}
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-[#165DFC] hover:bg-[#165DFC]/80 disabled:opacity-50 font-medium text-sm transition-colors"
              >
                {loading ? "Encrypting..." : "Connect Wallet"}
              </button>
            </>
          )}
        </>
      ) : (
        <div className="space-y-3">
          <div className="p-3 bg-[#15171a] rounded-xl space-y-2">
            <div className="flex justify-between">
              <span className="text-xs text-gray-500">Address</span>
              <span className="text-xs font-mono">{address?.slice(0, 6)}...{address?.slice(-4)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-xs text-gray-500">Signature Type</span>
              <span className="text-xs">{SIG_TYPE_LABELS[sigType]}</span>
            </div>
            {funderAddress && funderAddress !== address && (
              <div className="flex justify-between">
                <span className="text-xs text-gray-500">Funder</span>
                <span className="text-xs font-mono">{funderAddress.slice(0, 6)}...{funderAddress.slice(-4)}</span>
              </div>
            )}
          </div>
          <button
            onClick={() => { clearWallet(); resetForm(); }}
            className="w-full py-2 rounded-lg bg-red-600/20 text-red-400 hover:bg-red-600/30 font-medium text-sm transition-colors"
          >
            Disconnect Wallet
          </button>
        </div>
      )}

      {isModal && (
        <button
          onClick={() => setShowWalletModal(false)}
          className="w-full py-2 rounded-lg bg-[#1a1d23] text-gray-400 font-medium text-sm"
        >
          Close
        </button>
      )}
    </div>
  );

  if (isModal && showModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={() => setShowWalletModal(false)}>
        <div className="w-full max-w-md bg-[#0a0b0d] rounded-t-2xl p-6 space-y-4 max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
          <div className="text-lg font-bold">Wallet</div>
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 bg-[#15171a] rounded-xl">{content}</div>
  );
}
