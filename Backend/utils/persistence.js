import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SNAPSHOT_DIR = path.join(__dirname, '..', 'data');
const SNAPSHOT_FILE = path.join(SNAPSHOT_DIR, 'store-snapshot.json');

let isEmbeddedMode = false;
let saveTimer = null;

export function setEmbeddedPersistenceMode(enabled) {
  isEmbeddedMode = Boolean(enabled);
}

export function isEmbeddedPersistenceActive() {
  return isEmbeddedMode;
}

export async function restoreSnapshotIfAvailable() {
  try {
    if (!fs.existsSync(SNAPSHOT_FILE)) return false;
    const raw = fs.readFileSync(SNAPSHOT_FILE, 'utf-8');
    if (!raw.trim()) return false;
    const data = JSON.parse(raw);
    const db = mongoose.connection.db;
    if (!db) return false;

    const collections = Object.keys(data);
    if (collections.length === 0) return false;

    let totalRestored = 0;
    for (const colName of collections) {
      const docs = data[colName];
      if (!Array.isArray(docs) || docs.length === 0) continue;
      // Convert ISO date strings & ObjectId strings cleanly via EJSON-like revival
      const revived = docs.map(reviveDoc);
      await db.collection(colName).deleteMany({});
      await db.collection(colName).insertMany(revived);
      totalRestored += revived.length;
    }

    if (totalRestored > 0) {
      console.log(`💾 Restored ${totalRestored} persisted records from ${SNAPSHOT_FILE}`);
      return true;
    }
    return false;
  } catch (err) {
    console.warn('⚠️ Snapshot restore warning:', err.message);
    return false;
  }
}

function reviveDoc(val) {
  if (Array.isArray(val)) return val.map(reviveDoc);
  if (val && typeof val === 'object') {
    if (val.$oid && typeof val.$oid === 'string') {
      return new mongoose.Types.ObjectId(val.$oid);
    }
    if (val.$date && typeof val.$date === 'string') {
      return new Date(val.$date);
    }
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = reviveDoc(v);
    }
    return out;
  }
  return val;
}

function serializeDoc(val) {
  if (val instanceof mongoose.Types.ObjectId || (val && val._bsontype === 'ObjectId')) {
    return { $oid: val.toString() };
  }
  if (val instanceof Date) {
    return { $date: val.toISOString() };
  }
  if (Array.isArray(val)) return val.map(serializeDoc);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = serializeDoc(v);
    }
    return out;
  }
  return val;
}

export async function saveSnapshotNow() {
  if (!isEmbeddedMode || mongoose.connection.readyState !== 1) return;
  try {
    const db = mongoose.connection.db;
    if (!db) return;
    if (!fs.existsSync(SNAPSHOT_DIR)) {
      fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    }

    const cols = await db.listCollections().toArray();
    const dump = {};
    for (const col of cols) {
      if (col.name.startsWith('system.')) continue;
      const docs = await db.collection(col.name).find({}).toArray();
      dump[col.name] = docs.map(serializeDoc);
    }

    const tmpFile = `${SNAPSHOT_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(dump), 'utf-8');
    fs.renameSync(tmpFile, SNAPSHOT_FILE);
  } catch (err) {
    console.warn('⚠️ Snapshot save error:', err.message);
  }
}

export function scheduleSnapshotSave(delayMs = 1500) {
  if (!isEmbeddedMode) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveSnapshotNow();
  }, delayMs);
}
