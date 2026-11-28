import db from './db.js';
import { generateUuid } from './idService.js';

const QUOTA_ERROR_CODE = 'STORAGE_QUOTA_EXCEEDED';

export class StorageQuotaError extends Error {
  constructor(cause) {
    super('Local storage is full. Free some device space or back up and remove old bill photos.');
    this.name = 'StorageQuotaError';
    this.code = QUOTA_ERROR_CODE;
    this.cause = cause;
  }
}

function getTable(tableName) {
  if (typeof tableName !== 'string' || !db.tables.some((table) => table.name === tableName)) {
    throw new Error(`Unknown database table: ${String(tableName)}`);
  }
  return db.table(tableName);
}

function isQuotaExceeded(error) {
  return error?.name === 'QuotaExceededError'
    || error?.code === 22
    || /quota/i.test(error?.message ?? '');
}

async function withStorageErrorHandling(operation) {
  try {
    return await operation();
  } catch (error) {
    if (isQuotaExceeded(error)) throw new StorageQuotaError(error);
    throw error;
  }
}

export function createRecord(tableName, data = {}) {
  const table = getTable(tableName);
  const now = new Date().toISOString();
  const record = {
    ...data,
    id: generateUuid(),
    created_at: data.created_at ?? now,
    updated_at: now,
    synced: false,
    is_deleted: false,
  };

  return withStorageErrorHandling(async () => {
    await table.add(record);
    return record;
  });
}

export function updateRecord(tableName, id, patch = {}) {
  const table = getTable(tableName);
  const { id: ignoredId, created_at: ignoredCreatedAt, ...safePatch } = patch;
  void ignoredId;
  void ignoredCreatedAt;
  const changes = {
    ...safePatch,
    updated_at: new Date().toISOString(),
    synced: false,
  };

  return withStorageErrorHandling(async () => {
    const changed = await table.update(id, changes);
    if (!changed) throw new Error(`Record not found in ${tableName}: ${id}`);
    return table.get(id);
  });
}

export function softDeleteRecord(tableName, id) {
  return updateRecord(tableName, id, { is_deleted: true });
}

export function getActiveRecords(tableName) {
  return getTable(tableName).filter((record) => record.is_deleted !== true).toArray();
}

export { QUOTA_ERROR_CODE };
