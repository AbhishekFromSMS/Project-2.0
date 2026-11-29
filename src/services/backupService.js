import db from './db.js';

export const BACKUP_SCHEMA_VERSION = 1;
export const BACKUP_TABLES = [
  'sellers',
  'units',
  'products',
  'companies',
  'categories',
  'purchase_bills',
  'bill_items',
  'product_price_history',
  'bill_attachments',
  'app_settings',
  'sync_meta',
];

function bytesToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  if (typeof globalThis.btoa === 'function') return globalThis.btoa(binary);
  if (typeof globalThis.Buffer !== 'undefined') return globalThis.Buffer.from(bytes).toString('base64');
  throw new Error('Base64 encoding is unavailable');
}

function base64ToBytes(value) {
  if (typeof globalThis.atob === 'function') {
    const binary = globalThis.atob(value);
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  }
  if (typeof globalThis.Buffer !== 'undefined') return Uint8Array.from(globalThis.Buffer.from(value, 'base64'));
  throw new Error('Base64 decoding is unavailable');
}

async function serializeAttachment(record) {
  if (!(record?.blob instanceof Blob)) return record;
  const bytes = new Uint8Array(await record.blob.arrayBuffer());
  return {
    ...record,
    blob: {
      encoding: 'base64',
      mimeType: record.blob.type || record.mime_type || 'application/octet-stream',
      data: bytesToBase64(bytes),
    },
  };
}

export function deserializeAttachment(record) {
  const encoded = record?.blob;
  if (!encoded || encoded.encoding !== 'base64') return record;
  return {
    ...record,
    blob: new Blob([base64ToBytes(encoded.data)], {
      type: encoded.mimeType || record.mime_type || 'application/octet-stream',
    }),
  };
}

async function parseBackupInput(input) {
  if (typeof input === 'string') return JSON.parse(input);
  if (input && typeof input.text === 'function') return JSON.parse(await input.text());
  return input;
}

export async function buildBackupPayload() {
  const tableEntries = await Promise.all(BACKUP_TABLES.map(async (tableName) => {
    const records = await db.table(tableName).toArray();
    const safeRecords = tableName === 'bill_attachments'
      ? await Promise.all(records.map(serializeAttachment))
      : records;
    return [tableName, safeRecords];
  }));

  return {
    format: 'ShopTrackerDB-backup',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables: Object.fromEntries(tableEntries),
  };
}

export async function exportBackupToJson({ download = true, filename } = {}) {
  const payload = await buildBackupPayload();
  const json = JSON.stringify(payload, null, 2);
  if (!download) return json;
  if (!globalThis.document || !globalThis.URL?.createObjectURL) {
    throw new Error('Browser download is unavailable in this environment');
  }

  const blob = new Blob([json], { type: 'application/json' });
  const url = globalThis.URL.createObjectURL(blob);
  const anchor = globalThis.document.createElement('a');
  anchor.href = url;
  anchor.download = filename ?? `shop-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  globalThis.URL.revokeObjectURL(url);
  return blob;
}

export function validateBackupData(parsedOrText) {
  let payload;
  try {
    payload = typeof parsedOrText === 'string' ? JSON.parse(parsedOrText) : parsedOrText;
  } catch {
    throw new Error('Invalid backup file - your current data was NOT changed');
  }

  const validRoot = payload && typeof payload === 'object' && !Array.isArray(payload);
  const validVersion = payload?.schemaVersion === BACKUP_SCHEMA_VERSION;
  const validFormat = payload?.format === 'ShopTrackerDB-backup';
  const validTables = validRoot && payload.tables && typeof payload.tables === 'object'
    && BACKUP_TABLES.every((name) => Array.isArray(payload.tables[name]));
  const validAttachments = validTables && payload.tables.bill_attachments.every((record) => {
    if (!record || typeof record !== 'object') return false;
    if (record.blob == null || record.blob instanceof Blob) return true;
    return record.blob.encoding === 'base64'
      && typeof record.blob.data === 'string'
      && typeof record.blob.mimeType === 'string';
  });

  if (!validRoot || !validVersion || !validFormat || !validTables || !validAttachments) {
    throw new Error('Invalid backup file - your current data was NOT changed');
  }
  return payload;
}

export async function restoreBackup(fileOrPayload) {
  let parsed;
  try {
    parsed = await parseBackupInput(fileOrPayload);
  } catch {
    throw new Error('Invalid backup file - your current data was NOT changed');
  }
  const payload = validateBackupData(parsed);
  const restoredTables = Object.fromEntries(BACKUP_TABLES.map((tableName) => [
    tableName,
    tableName === 'bill_attachments'
      ? payload.tables[tableName].map(deserializeAttachment)
      : payload.tables[tableName],
  ]));
  const dexieTables = BACKUP_TABLES.map((name) => db.table(name));

  await db.transaction('rw', ...dexieTables, async () => {
    for (const tableName of BACKUP_TABLES) {
      const table = db.table(tableName);
      await table.clear();
      if (restoredTables[tableName].length) await table.bulkAdd(restoredTables[tableName]);
    }
  });

  return {
    restored: true,
    counts: Object.fromEntries(BACKUP_TABLES.map((name) => [name, restoredTables[name].length])),
  };
}

