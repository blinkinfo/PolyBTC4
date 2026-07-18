// PolyBTC — Secure encrypted storage via Web Crypto API + IndexedDB
"use client";

const DB_NAME = "polybtc-secure";
const DB_VERSION = 1;
const STORE_NAME = "wallet";

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbGet(key: string): Promise<string | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function dbSet(key: string, value: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbDelete(key: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Derive a 256-bit AES-GCM key from a user password using PBKDF2.
 */
async function deriveKey(password: string, saltBytes: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const salt = new Uint8Array(saltBytes);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600_000, hash: "SHA-512" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/** Encrypt private key with password. Returns base64( salt + iv + ciphertext ). */
export async function encryptPrivateKey(privateKey: string, password: string): Promise<string> {
  const salt = new Uint8Array(crypto.getRandomValues(new Uint8Array(16)).buffer);
  const iv = new Uint8Array(crypto.getRandomValues(new Uint8Array(12)).buffer);
  const key = await deriveKey(password, salt);

  const enc = new TextEncoder();
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    enc.encode(privateKey)
  ));

  // Pack: salt (16) + iv (12) + ciphertext
  const packed = new Uint8Array(16 + 12 + ciphertext.byteLength);
  packed.set(salt, 0);
  packed.set(iv, 16);
  packed.set(ciphertext, 28);

  return btoa(String.fromCharCode(...packed));
}

/** Decrypt private key from packed blob. */
export async function decryptPrivateKey(blob: string, password: string): Promise<string> {
  const packed = Uint8Array.from(atob(blob), (c) => c.charCodeAt(0));
  const salt = new Uint8Array(packed.slice(0, 16).buffer);
  const iv = new Uint8Array(packed.slice(16, 28).buffer);
  const ciphertext = packed.slice(28);

  const key = await deriveKey(password, salt);

  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext
  );

  return new TextDecoder().decode(decrypted);
}

// ----- Public API -----

export async function storeEncryptedKey(key: string, encryptedBlob: string): Promise<void> {
  await dbSet(`key:${key}`, encryptedBlob);
}

export async function loadEncryptedKey(key: string): Promise<string | null> {
  return dbGet(`key:${key}`);
}

export async function removeKey(key: string): Promise<void> {
  await dbDelete(`key:${key}`);
}

export async function storeSessionValue(key: string, value: string): Promise<void> {
  await dbSet(`session:${key}`, value);
}

export async function loadSessionValue(key: string): Promise<string | null> {
  return dbGet(`session:${key}`);
}

export async function clearSession(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const keys = store.getAllKeys();
    keys.onsuccess = () => {
      for (const k of keys.result) {
        if (typeof k === "string" && k.startsWith("session:")) {
          store.delete(k);
        }
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
