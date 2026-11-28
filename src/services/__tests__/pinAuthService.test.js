import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearLocalPins,
  getThrottleStatus,
  setupPins,
  validatePinSetup,
  verifyLoginPin,
  verifyOwnerPin,
} from '../pinAuthService.js';

function installStorage() {
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
    clear: () => values.clear(),
  };
  return values;
}

describe('pinAuthService', () => {
  afterEach(() => {
    clearLocalPins();
    delete globalThis.localStorage;
    vi.useRealTimers();
  });

  it('rejects identical PINs and mismatched confirmations', () => {
    expect(validatePinSetup({ loginPin: '1234', confirmLoginPin: '1235', ownerPin: '5678', confirmOwnerPin: '5678' }))
      .toMatchObject({ valid: false, errorCode: 'loginPinMismatch' });
    expect(validatePinSetup({ loginPin: '1234', confirmLoginPin: '1234', ownerPin: '5678', confirmOwnerPin: '5679' }))
      .toMatchObject({ valid: false, errorCode: 'ownerPinMismatch' });
    expect(validatePinSetup({ loginPin: '1234', confirmLoginPin: '1234', ownerPin: '1234', confirmOwnerPin: '1234' }))
      .toMatchObject({ valid: false, errorCode: 'pinsMustBeDistinct' });
  });

  it('stores salted derived verifiers and keeps roles exclusive', async () => {
    const storage = installStorage();
    expect(await setupPins({ loginPin: '1234', confirmLoginPin: '1234', ownerPin: '5678', confirmOwnerPin: '5678' }))
      .toEqual({ ok: true });
    const stored = JSON.parse(storage.get('spt_local_pin_auth_v1'));
    expect(stored.login.hash).not.toBe('1234');
    expect(stored.owner.hash).not.toBe('5678');
    expect(stored.login.salt).not.toBe('1234');
    expect(stored.owner.salt).not.toBe('5678');
    expect(stored.login.iterations).toBeGreaterThan(1);

    expect(await verifyLoginPin('1234')).toMatchObject({ ok: true, role: 'staff' });
    expect(await verifyOwnerPin('5678')).toMatchObject({ ok: true, role: 'owner' });
    expect(await verifyLoginPin('5678')).toMatchObject({ ok: false });
    expect(await verifyOwnerPin('1234')).toMatchObject({ ok: false });
  });

  it('throttles the third consecutive wrong attempt', async () => {
    vi.useFakeTimers();
    installStorage();
    await setupPins({ loginPin: '1234', confirmLoginPin: '1234', ownerPin: '5678', confirmOwnerPin: '5678' });
    expect((await verifyLoginPin('0000')).errorCode).toBe('wrongPin');
    expect((await verifyLoginPin('0000')).errorCode).toBe('wrongPin');
    expect((await verifyLoginPin('0000')).errorCode).toBe('throttled');
    expect(getThrottleStatus('login')).toMatchObject({ isLocked: true, failedCount: 3 });
    expect((await verifyLoginPin('1234')).errorCode).toBe('throttled');
    vi.advanceTimersByTime(5000);
    expect(await verifyLoginPin('1234')).toMatchObject({ ok: true, role: 'staff' });
  });
});
