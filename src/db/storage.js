import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { INITIAL_VEHICLES } from './presets';

const IDB_NAME = 'mi_garaje_db';
const IDB_VERSION = 1;
const IDB_STORE = 'state';
const IDB_KEY = 'main';
const LS_KEY = 'mi_garaje_state_v1';

function createInitialState() {
  return {
    schemaVersion: 1,
    vehicles: INITIAL_VEHICLES.map((v) => ({ ...v })),
    records: [],
    updatedAt: new Date().toISOString(),
  };
}

function openIdb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readIdb() {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    const req = store.get(IDB_KEY);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

async function writeIdb(data) {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const req = store.put(data, IDB_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

function readLocalStorage() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.vehicles) && Array.isArray(parsed.records)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeLocalStorage(data) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  } catch {
    // Si localStorage falla por cuota, IndexedDB sigue guardando la copia principal.
  }
}

export async function loadDatabase() {
  try {
    const fromIdb = await readIdb();
    if (fromIdb && Array.isArray(fromIdb.vehicles) && Array.isArray(fromIdb.records)) {
      writeLocalStorage(fromIdb);
      return fromIdb;
    }
  } catch {
    // Fallback a localStorage si IndexedDB falla
  }

  const fromLs = readLocalStorage();
  if (fromLs) {
    try {
      await writeIdb(fromLs);
    } catch {
      // Ignorar si IndexedDB no está disponible
    }
    return fromLs;
  }

  const initial = createInitialState();
  await saveDatabase(initial);
  return initial;
}

export async function saveDatabase(data) {
  const payload = {
    schemaVersion: 1,
    vehicles: Array.isArray(data.vehicles) ? data.vehicles : [],
    records: Array.isArray(data.records) ? data.records : [],
    updatedAt: new Date().toISOString(),
  };

  writeLocalStorage(payload);
  try {
    await writeIdb(payload);
  } catch {
    // localStorage mantiene los datos si IndexedDB falla
  }
  return payload;
}

export async function exportBackup(data) {
  const today = new Date().toISOString().slice(0, 10);
  const fileName = `mi-garaje-respaldo-${today}.json`;

  const backupPayload = {
    schemaVersion: 1,
    app: 'Mi Garaje',
    exportedAt: new Date().toISOString(),
    vehicles: data.vehicles || [],
    records: data.records || [],
  };

  const jsonString = JSON.stringify(backupPayload, null, 2);

  if (Capacitor.isNativePlatform()) {
    await Filesystem.writeFile({
      path: fileName,
      data: jsonString,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });

    const { uri } = await Filesystem.getUri({
      directory: Directory.Cache,
      path: fileName,
    });

    await Share.share({
      title: 'Respaldo Mi Garaje',
      text: `Respaldo de Mi Garaje (${backupPayload.vehicles.length} vehículos, ${backupPayload.records.length} registros)`,
      url: uri,
      dialogTitle: 'Guardar o enviar respaldo',
    });

    return { method: 'share', fileName };
  }

  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return { method: 'download', fileName };
}

export function parseBackupFile(text) {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'El archivo no tiene un formato JSON válido.' };
    }

    if (!Array.isArray(parsed.vehicles) || !Array.isArray(parsed.records)) {
      return {
        valid: false,
        error: 'El respaldo no contiene las listas de vehículos o registros.',
      };
    }

    const vehicles = parsed.vehicles
      .filter((v) => v && typeof v.id === 'string' && typeof v.name === 'string')
      .map((v) => ({
        id: v.id,
        name: v.name.trim(),
        type: ['moto', 'carro', 'camioneta'].includes(v.type) ? v.type : 'carro',
        subtitle: typeof v.subtitle === 'string' ? v.subtitle : '',
        odometer: Number.isFinite(Number(v.odometer)) ? Math.max(0, Math.round(Number(v.odometer))) : 0,
        createdAt: v.createdAt || new Date().toISOString(),
      }));

    if (vehicles.length === 0 && parsed.vehicles.length > 0) {
      return { valid: false, error: 'No se encontraron vehículos válidos en el respaldo.' };
    }

    const vehicleIds = new Set(vehicles.map((v) => v.id));

    const records = parsed.records
      .filter((r) => r && typeof r.id === 'string' && vehicleIds.has(r.vehicleId))
      .map((r) => ({
        id: r.id,
        vehicleId: r.vehicleId,
        category: typeof r.category === 'string' ? r.category : 'otro',
        title: typeof r.title === 'string' && r.title.trim() ? r.title.trim() : 'Mantenimiento',
        odometer: Number.isFinite(Number(r.odometer)) ? Math.max(0, Math.round(Number(r.odometer))) : 0,
        date: typeof r.date === 'string' && r.date ? r.date : new Date().toISOString().slice(0, 10),
        intervalKm:
          Number.isFinite(Number(r.intervalKm)) && Number(r.intervalKm) > 0
            ? Math.round(Number(r.intervalKm))
            : 0,
        cost: typeof r.cost === 'string' || typeof r.cost === 'number' ? String(r.cost) : '',
        notes: typeof r.notes === 'string' ? r.notes : '',
        createdAt: r.createdAt || new Date().toISOString(),
      }));

    return {
      valid: true,
      data: {
        schemaVersion: 1,
        vehicles,
        records,
        updatedAt: new Date().toISOString(),
      },
      summary: {
        vehiclesCount: vehicles.length,
        recordsCount: records.length,
        exportedAt: parsed.exportedAt || null,
      },
    };
  } catch {
    return { valid: false, error: 'No se pudo leer el archivo JSON. Verifica que sea un respaldo válido.' };
  }
}
