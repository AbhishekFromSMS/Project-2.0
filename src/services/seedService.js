import db from './db.js';
import seedSellers from '../data/seedSellers.js';
import seedUnits from '../data/seedUnits.js';
import { generateUuid } from './idService.js';

const SEED_MARKER_ID = 'seed_initialized';

const DEFAULT_SETTINGS = {
  id: 'default',
  shopName: 'ShyamBihari General Store',
  shopLocation: 'Lohta, Varanasi, UP',
  theme: 'light',
  staffCanViewKhareedRate: true,
  language: 'en',
  activeTaxSlabs: [0, 5, 18],
  enableQuantityBreakdown: true,
  enableCustomUnits: true,
  enableBillPhoto: true,
  enableCameraCapture: true,
  enablePhotoLink: true,
  enableGlobalSearch: true,
  searchShowsMrp: true,
  searchShowsLastPrice: true,
};

function stampSeedRecord(record, timestamp) {
  return {
    ...record,
    id: generateUuid(),
    created_at: timestamp,
    updated_at: timestamp,
    synced: false,
    is_deleted: false,
  };
}

export async function initializeSeedData() {
  return db.transaction('rw', db.sellers, db.units, db.app_settings, db.sync_meta, async () => {
    const now = new Date().toISOString();
    const marker = await db.sync_meta.get(SEED_MARKER_ID);
    const alreadySeeded = marker?.value === true || marker?.seed_initialized === true;

    if (!alreadySeeded) {
      await db.sellers.bulkAdd(seedSellers.map((seller) => stampSeedRecord(seller, now)));
      await db.units.bulkAdd(seedUnits.map((unit) => stampSeedRecord(unit, now)));
      await db.sync_meta.put({
        id: SEED_MARKER_ID,
        value: true,
        seed_initialized: true,
        updated_at: now,
      });
    }

    if (!(await db.app_settings.get(DEFAULT_SETTINGS.id))) {
      await db.app_settings.add({
        ...DEFAULT_SETTINGS,
        created_at: now,
        updated_at: now,
        synced: false,
        is_deleted: false,
      });
    }

    return { seeded: !alreadySeeded, settingsInitialized: true };
  });
}

export { DEFAULT_SETTINGS, SEED_MARKER_ID };
