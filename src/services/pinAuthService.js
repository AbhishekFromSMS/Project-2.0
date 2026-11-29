import { sharedShopEnabled, shopRequest } from './sharedShop.js';
const PIN_STORAGE_KEY = 'spt_local_pin_auth_v1';
const PIN_THROTTLE_KEY = 'spt_local_pin_throttle_v1';
const PBKDF2_ITERATIONS = 100000;
const KEY_LENGTH_BYTES = 32;
const SALT_LENGTH_BYTES = 16;

const THROTTLE_STEPS_MS = [
  0,
  0,
  5000, // 3rd consecutive failure
  15000, // 4th consecutive failure
  30000, // 5th consecutive failure
  60000, // 6th+ consecutive failure
];

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256Bytes(messageBytes) {
  const bitLen = messageBytes.length * 8;
  const paddedLen = Math.ceil((messageBytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(messageBytes);
  padded[messageBytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
}

function hmacSha256(keyBytes, dataBytes) {
  const blockSize = 64;
  const key = keyBytes.length > blockSize ? sha256Bytes(keyBytes) : keyBytes;
  const oPad = new Uint8Array(blockSize);
  const iPad = new Uint8Array(blockSize);

  for (let i = 0; i < blockSize; i += 1) {
    const k = key[i] || 0;
    oPad[i] = k ^ 0x5c;
    iPad[i] = k ^ 0x36;
  }

  const inner = new Uint8Array(blockSize + dataBytes.length);
  inner.set(iPad);
  inner.set(dataBytes, blockSize);
  const innerHash = sha256Bytes(inner);

  const outer = new Uint8Array(blockSize + innerHash.length);
  outer.set(oPad);
  outer.set(innerHash, blockSize);
  return sha256Bytes(outer);
}

function pbkdf2Sha256Fallback(passwordBytes, saltBytes, iterations, keyLen) {
  const blockCount = Math.ceil(keyLen / 32);
  const derived = new Uint8Array(blockCount * 32);

  for (let blockIdx = 1; blockIdx <= blockCount; blockIdx += 1) {
    const saltBlock = new Uint8Array(saltBytes.length + 4);
    saltBlock.set(saltBytes);
    saltBlock[saltBytes.length] = (blockIdx >>> 24) & 0xff;
    saltBlock[saltBytes.length + 1] = (blockIdx >>> 16) & 0xff;
    saltBlock[saltBytes.length + 2] = (blockIdx >>> 8) & 0xff;
    saltBlock[saltBytes.length + 3] = blockIdx & 0xff;

    let u = hmacSha256(passwordBytes, saltBlock);
    const t = new Uint8Array(u);

    for (let iter = 1; iter < iterations; iter += 1) {
      u = hmacSha256(passwordBytes, u);
      for (let j = 0; j < t.length; j += 1) {
        t[j] ^= u[j];
      }
    }

    derived.set(t, (blockIdx - 1) * 32);
  }

  return derived.slice(0, keyLen);
}

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(encoded) {
  const binary = atob(encoded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function generateSaltBytes() {
  const bytes = new Uint8Array(SALT_LENGTH_BYTES);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
    return bytes;
  }
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
}

async function derivePinHashBytes(pin, saltBytes, iterations = PBKDF2_ITERATIONS) {
  const encodedPin = new TextEncoder().encode(pin);

  if (globalThis.crypto?.subtle) {
    const keyMaterial = await globalThis.crypto.subtle.importKey(
      'raw',
      encodedPin,
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derivedBuffer = await globalThis.crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations,
        hash: 'SHA-256',
      },
      keyMaterial,
      KEY_LENGTH_BYTES * 8
    );
    return new Uint8Array(derivedBuffer);
  }

  return pbkdf2Sha256Fallback(encodedPin, saltBytes, iterations, KEY_LENGTH_BYTES);
}

function timingSafeEqual(bytesA, bytesB) {
  if (!bytesA || !bytesB || bytesA.length !== bytesB.length) return false;
  let diff = 0;
  for (let i = 0; i < bytesA.length; i += 1) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

function readLocalJson(key) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeLocalJson(key, value) {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function isValidVerifierEntry(entry) {
  return Boolean(
    entry &&
      typeof entry.salt === 'string' &&
      entry.salt.length > 0 &&
      typeof entry.hash === 'string' &&
      entry.hash.length > 0 &&
      Number.isInteger(entry.iterations) &&
      entry.iterations > 0
  );
}

function readPinStore() {
  const parsed = readLocalJson(PIN_STORAGE_KEY);
  if (!parsed || typeof parsed !== 'object') return null;
  if (!isValidVerifierEntry(parsed.login) || !isValidVerifierEntry(parsed.owner)) {
    return null;
  }
  return parsed;
}

function readThrottleStore() {
  const parsed = readLocalJson(PIN_THROTTLE_KEY);
  if (!parsed || typeof parsed !== 'object') {
    return {
      login: { failedCount: 0, lockedUntil: 0 },
      owner: { failedCount: 0, lockedUntil: 0 },
    };
  }
  return {
    login: {
      failedCount: Number(parsed.login?.failedCount) || 0,
      lockedUntil: Number(parsed.login?.lockedUntil) || 0,
    },
    owner: {
      failedCount: Number(parsed.owner?.failedCount) || 0,
      lockedUntil: Number(parsed.owner?.lockedUntil) || 0,
    },
  };
}

function writeThrottleBucket(roleKey, bucket) {
  const store = readThrottleStore();
  store[roleKey] = bucket;
  writeLocalJson(PIN_THROTTLE_KEY, store);
}

export function isValidPin(pin) {
  return typeof pin === 'string' && /^\d{4}$/.test(pin);
}

export function isPinConfigured() {
  return Boolean(readPinStore());
}

export function getThrottleStatus(role = 'login') {
  const roleKey = role === 'owner' ? 'owner' : 'login';
  const store = readThrottleStore();
  const bucket = store[roleKey];
  const now = Date.now();
  const remainingMs = Math.max(0, (bucket?.lockedUntil || 0) - now);

  return {
    isLocked: remainingMs > 0,
    remainingMs,
    remainingSeconds: remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0,
    failedCount: bucket?.failedCount || 0,
  };
}

export function validatePinSetup({ loginPin, confirmLoginPin, ownerPin, confirmOwnerPin }) {
  if (!isValidPin(loginPin)) {
    return { valid: false, errorCode: 'invalidLoginPinFormat' };
  }
  if (loginPin !== confirmLoginPin) {
    return { valid: false, errorCode: 'loginPinMismatch' };
  }
  if (!isValidPin(ownerPin)) {
    return { valid: false, errorCode: 'invalidOwnerPinFormat' };
  }
  if (ownerPin !== confirmOwnerPin) {
    return { valid: false, errorCode: 'ownerPinMismatch' };
  }
  if (loginPin === ownerPin) {
    return { valid: false, errorCode: 'pinsMustBeDistinct' };
  }
  return { valid: true };
}

async function createVerifier(pin) {
  const saltBytes = generateSaltBytes();
  const hashBytes = await derivePinHashBytes(pin, saltBytes, PBKDF2_ITERATIONS);
  return {
    algo: 'pbkdf2-sha256',
    iterations: PBKDF2_ITERATIONS,
    salt: bytesToBase64(saltBytes),
    hash: bytesToBase64(hashBytes),
  };
}

export async function setupPins({ loginPin, confirmLoginPin, ownerPin, confirmOwnerPin }) {
  const validation = validatePinSetup({
    loginPin,
    confirmLoginPin,
    ownerPin,
    confirmOwnerPin,
  });

  if (!validation.valid) {
    return { ok: false, errorCode: validation.errorCode };
  }

  const [loginVerifier, ownerVerifier] = await Promise.all([
    createVerifier(loginPin),
    createVerifier(ownerPin),
  ]);

  const nowIso = new Date().toISOString();
  const saved = writeLocalJson(PIN_STORAGE_KEY, {
    version: 1,
    scope: 'device-local-only',
    login: loginVerifier,
    owner: ownerVerifier,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  if (!saved) {
    return { ok: false, errorCode: 'storageUnavailable' };
  }

  writeLocalJson(PIN_THROTTLE_KEY, {
    login: { failedCount: 0, lockedUntil: 0 },
    owner: { failedCount: 0, lockedUntil: 0 },
  });

  return { ok: true };
}

async function verifyRolePin(roleKey, pin) {
  const store = readPinStore();
  if (!store) {
    return { ok: false, errorCode: 'notConfigured' };
  }

  const throttle = getThrottleStatus(roleKey);
  if (throttle.isLocked) {
    return {
      ok: false,
      errorCode: 'throttled',
      remainingMs: throttle.remainingMs,
      remainingSeconds: throttle.remainingSeconds,
      failedCount: throttle.failedCount,
    };
  }

  if (!isValidPin(pin)) {
    return { ok: false, errorCode: 'invalidPinFormat' };
  }

  const verifier = store[roleKey];
  const saltBytes = base64ToBytes(verifier.salt);
  const expectedHashBytes = base64ToBytes(verifier.hash);
  const candidateHashBytes = await derivePinHashBytes(pin, saltBytes, verifier.iterations);

  if (timingSafeEqual(candidateHashBytes, expectedHashBytes)) {
    writeThrottleBucket(roleKey, { failedCount: 0, lockedUntil: 0 });
    return {
      ok: true,
      role: roleKey === 'owner' ? 'owner' : 'staff',
    };
  }

  const nextFailedCount = throttle.failedCount + 1;
  const stepIndex = Math.min(nextFailedCount - 1, THROTTLE_STEPS_MS.length - 1);
  const lockDurationMs = THROTTLE_STEPS_MS[stepIndex];
  const lockedUntil = lockDurationMs > 0 ? Date.now() + lockDurationMs : 0;

  writeThrottleBucket(roleKey, {
    failedCount: nextFailedCount,
    lockedUntil,
  });

  return {
    ok: false,
    errorCode: lockDurationMs > 0 ? 'throttled' : 'wrongPin',
    failedCount: nextFailedCount,
    remainingMs: lockDurationMs,
    remainingSeconds: lockDurationMs > 0 ? Math.ceil(lockDurationMs / 1000) : 0,
  };
}

export function verifyLoginPin(pin) {
  return verifyRolePin('login', pin);
}

export function verifyOwnerPin(pin) {
  if(sharedShopEnabled) return shopRequest('login',{role:'owner',pin})
    .then(()=>({ok:true}),()=>({ok:false,errorCode:'wrongPin'}));
  return verifyRolePin('owner', pin);
}

export function clearLocalPins() {
  try {
    globalThis.localStorage?.removeItem(PIN_STORAGE_KEY);
    globalThis.localStorage?.removeItem(PIN_THROTTLE_KEY);
    return true;
  } catch {
    return false;
  }
}
