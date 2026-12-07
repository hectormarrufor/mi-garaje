import React, { useEffect, useMemo, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  Bike,
  Car,
  CloudDownload,
  Gauge,
  Pencil,
  Plus,
  Truck,
  Wrench,
} from 'lucide-react';
import BackupModal from './components/BackupModal';
import RecordModal from './components/RecordModal';
import VehicleModal from './components/VehicleModal';
import { exportBackup, loadDatabase, saveDatabase } from './db/storage';

function VehicleIcon({ type, size = 18 }) {
  if (type === 'moto') return <Bike size={size} />;
  if (type === 'camioneta') return <Truck size={size} />;
  return <Car size={size} />;
}

function formatKm(value) {
  return Number(value || 0).toLocaleString('es-VE');
}

function formatDate(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getVehicleReminders(vehicle, allRecords) {
  if (!vehicle) return [];
  const vehicleRecords = allRecords.filter(
    (r) => r.vehicleId === vehicle.id && Number(r.intervalKm) > 0
  );

  // Tomar el registro más reciente (mayor odómetro, y luego fecha) por categoría/título
  const latestByGroup = new Map();
  for (const rec of vehicleRecords) {
    const groupKey =
      rec.category && rec.category !== 'otro'
        ? rec.category
        : `otro:${rec.title.toLowerCase().trim()}`;
    const prev = latestByGroup.get(groupKey);
    if (
      !prev ||
      rec.odometer > prev.odometer ||
      (rec.odometer === prev.odometer && rec.date > prev.date)
    ) {
      latestByGroup.set(groupKey, rec);
    }
  }

  return Array.from(latestByGroup.values())
    .map((rec) => {
      const targetKm = rec.odometer + rec.intervalKm;
      const remaining = targetKm - vehicle.odometer;
      const used = Math.max(0, vehicle.odometer - rec.odometer);
      const pct = Math.min(100, Math.round((used / rec.intervalKm) * 100));

      let status = 'ok';
      let badgeText = `Faltan ${formatKm(remaining)} km`;
      if (remaining <= 0) {
        status = 'danger';
        badgeText =
          remaining === 0 ? 'Toca ahora' : `Vencido hace ${formatKm(Math.abs(remaining))} km`;
      } else if (remaining <= Math.max(500, rec.intervalKm * 0.15)) {
        status = 'warn';
      }

      return {
        record: rec,
        targetKm,
        remaining,
        pct,
        status,
        badgeText,
      };
    })
    .sort((a, b) => a.remaining - b.remaining);
}

export default function App() {
  const [db, setDb] = useState(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [odometerInput, setOdometerInput] = useState('');
  const [confirmLowerOdometer, setConfirmLowerOdometer] = useState(false);

  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [prefillCategory, setPrefillCategory] = useState(null);

  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);

  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    let active = true;
    loadDatabase().then((loaded) => {
      if (!active) return;
      setDb(loaded);
      const firstId = loaded.vehicles[0]?.id || '';
      setSelectedVehicleId(firstId);
      setOdometerInput(String(loaded.vehicles[0]?.odometer ?? 0));
    });

    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
      StatusBar.setBackgroundColor({ color: '#0b1218' }).catch(() => {});
    }

    return () => {
      active = false;
    };
  }, []);

  // Botón atrás en Android cierra modales antes de salir
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listenerPromise = CapApp.addListener('backButton', () => {
      if (recordModalOpen) {
        setRecordModalOpen(false);
      } else if (vehicleModalOpen) {
        setVehicleModalOpen(false);
      } else if (backupModalOpen) {
        setBackupModalOpen(false);
      } else {
        CapApp.exitApp();
      }
    });

    return () => {
      listenerPromise.then((h) => h.remove()).catch(() => {});
    };
  }, [recordModalOpen, vehicleModalOpen, backupModalOpen]);

  const activeVehicle = useMemo(() => {
    if (!db?.vehicles?.length) return null;
    return db.vehicles.find((v) => v.id === selectedVehicleId) || db.vehicles[0];
  }, [db, selectedVehicleId]);

  useEffect(() => {
    if (activeVehicle) {
      setOdometerInput(String(activeVehicle.odometer ?? 0));
      setConfirmLowerOdometer(false);
    }
  }, [activeVehicle?.id, activeVehicle?.odometer]);

  const activeRecords = useMemo(() => {
    if (!db || !activeVehicle) return [];
    return db.records
      .filter((r) => r.vehicleId === activeVehicle.id)
      .sort((a, b) => {
        if (b.odometer !== a.odometer) return b.odometer - a.odometer;
        return (b.date || '').localeCompare(a.date || '');
      });
  }, [db, activeVehicle]);

  const activeReminders = useMemo(() => {
    if (!db || !activeVehicle) return [];
    return getVehicleReminders(activeVehicle, db.records);
  }, [db, activeVehicle]);

  const vehicleAlertMap = useMemo(() => {
    if (!db) return new Map();
    const map = new Map();
    for (const v of db.vehicles) {
      const rems = getVehicleReminders(v, db.records);
      if (rems.some((r) => r.status === 'danger')) {
        map.set(v.id, 'danger');
      } else if (rems.some((r) => r.status === 'warn')) {
        map.set(v.id, 'warn');
      }
    }
    return map;
  }, [db]);

  const persist = async (nextDb) => {
    setDb(nextDb);
    await saveDatabase(nextDb);
  };

  const handleUpdateOdometer = async (e) => {
    e.preventDefault();
    if (!activeVehicle || !db) return;
    const nextVal = Math.max(0, Math.round(Number(odometerInput) || 0));

    if (nextVal < activeVehicle.odometer && !confirmLowerOdometer) {
      setConfirmLowerOdometer(true);
      return;
    }

    const nextDb = {
      ...db,
      vehicles: db.vehicles.map((v) =>
        v.id === activeVehicle.id ? { ...v, odometer: nextVal } : v
      ),
    };
    setConfirmLowerOdometer(false);
    await persist(nextDb);
    showToast(`Odómetro de ${activeVehicle.name} actualizado a ${formatKm(nextVal)} km`);
  };

  const handleSaveRecord = async (record, newVehicleOdometer) => {
    if (!db) return;
    const exists = db.records.some((r) => r.id === record.id);
    const nextRecords = exists
      ? db.records.map((r) => (r.id === record.id ? record : r))
      : [record, ...db.records];

    const nextVehicles =
      newVehicleOdometer !== null
        ? db.vehicles.map((v) =>
            v.id === record.vehicleId ? { ...v, odometer: newVehicleOdometer } : v
          )
        : db.vehicles;

    await persist({
      ...db,
      vehicles: nextVehicles,
      records: nextRecords,
    });
    setRecordModalOpen(false);
    setEditingRecord(null);
    setPrefillCategory(null);
    showToast(exists ? 'Registro actualizado' : 'Mantenimiento guardado');
  };

  const handleDeleteRecord = async (recordId) => {
    if (!db) return;
    await persist({
      ...db,
      records: db.records.filter((r) => r.id !== recordId),
    });
    setRecordModalOpen(false);
    setEditingRecord(null);
    showToast('Registro eliminado');
  };

  const handleSaveVehicle = async (vehicle) => {
    if (!db) return;
    const exists = db.vehicles.some((v) => v.id === vehicle.id);
    const nextVehicles = exists
      ? db.vehicles.map((v) => (v.id === vehicle.id ? vehicle : v))
      : [...db.vehicles, vehicle];

    await persist({
      ...db,
      vehicles: nextVehicles,
    });
    setSelectedVehicleId(vehicle.id);
    setVehicleModalOpen(false);
    setEditingVehicle(null);
    showToast(exists ? 'Vehículo actualizado' : `${vehicle.name} añadido`);
  };

  const handleDeleteVehicle = async (vehicleId) => {
    if (!db || db.vehicles.length <= 1) return;
    const nextVehicles = db.vehicles.filter((v) => v.id !== vehicleId);
    const nextRecords = db.records.filter((r) => r.vehicleId !== vehicleId);
    await persist({
      ...db,
      vehicles: nextVehicles,
      records: nextRecords,
    });
    setSelectedVehicleId(nextVehicles[0]?.id || '');
    setVehicleModalOpen(false);
    setEditingVehicle(null);
    showToast('Vehículo eliminado');
  };

  const handleExportBackup = async () => {
    if (!db) return;
    const res = await exportBackup(db);
    if (res.method === 'download') {
      showToast(`Respaldo descargado: ${res.fileName}`);
    } else {
      showToast('Respaldo listo para guardar o compartir');
    }
  };

  const handleRestoreBackup = async (restoredData) => {
    await persist(restoredData);
    setSelectedVehicleId(restoredData.vehicles[0]?.id || '');
    setBackupModalOpen(false);
    showToast('Base de datos restaurada correctamente');
  };

  if (!db) {
    return (
      <div className="app-shell">
        <div className="card">Cargando garaje...</div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div className="brand-icon">
            <Wrench size={20} />
          </div>
          <div>
            <h1 className="brand-title">Mi Garaje</h1>
            <p className="brand-subtitle">Control local de mantenimiento</p>
          </div>
        </div>

        <button
          type="button"
          className="icon-btn-pill"
          onClick={() => setBackupModalOpen(true)}
        >
          <CloudDownload size={16} />
          <span>Respaldo</span>
        </button>
      </header>

      <nav className="vehicle-strip" aria-label="Vehículos">
        {db.vehicles.map((v) => {
          const alertStatus = vehicleAlertMap.get(v.id);
          return (
            <button
              key={v.id}
              type="button"
              className={`vehicle-pill ${activeVehicle?.id === v.id ? 'active' : ''}`}
              onClick={() => setSelectedVehicleId(v.id)}
            >
              <VehicleIcon type={v.type} size={16} />
              <span>{v.name}</span>
              {alertStatus && <span className={`alert-dot ${alertStatus}`} />}
            </button>
          );
        })}

        <button
          type="button"
          className="vehicle-pill add-pill"
          onClick={() => {
            setEditingVehicle(null);
            setVehicleModalOpen(true);
          }}
        >
          <Plus size={16} />
          <span>Añadir</span>
        </button>
      </nav>

      {activeVehicle && (
        <section className="card">
          <div className="vehicle-card-top">
            <div className="vehicle-name-row">
              <div className="vehicle-badge-icon">
                <VehicleIcon type={activeVehicle.type} size={22} />
              </div>
              <div>
                <h2 className="vehicle-name">{activeVehicle.name}</h2>
                <p className="vehicle-subtitle">
                  {activeVehicle.subtitle ||
                    (activeVehicle.type === 'moto'
                      ? 'Motocicleta'
                      : activeVehicle.type === 'camioneta'
                        ? 'Camioneta'
                        : 'Automóvil')}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="ghost-icon-btn"
              onClick={() => {
                setEditingVehicle(activeVehicle);
                setVehicleModalOpen(true);
              }}
              aria-label="Editar vehículo"
            >
              <Pencil size={16} />
            </button>
          </div>

          <div className="odometer-display">
            <span className="odometer-label">Odómetro actual</span>
            <div>
              <span className="odometer-value">{formatKm(activeVehicle.odometer)}</span>
              <span className="odometer-unit">km</span>
            </div>
          </div>

          <form className="odometer-form" onSubmit={handleUpdateOdometer}>
            <input
              className="odometer-input"
              type="number"
              inputMode="numeric"
              min="0"
              aria-label="Nuevo odómetro en kilómetros"
              value={odometerInput}
              onChange={(e) => {
                setOdometerInput(e.target.value);
                setConfirmLowerOdometer(false);
              }}
            />
            <button type="submit" className="btn-primary">
              <Gauge size={17} />
              <span>{confirmLowerOdometer ? 'Confirmar' : 'Actualizar'}</span>
            </button>
          </form>

          {confirmLowerOdometer && (
            <div className="error-box" style={{ marginTop: '10px' }}>
              El valor ingresado es menor al actual ({formatKm(activeVehicle.odometer)} km). Toca{' '}
              <strong>Confirmar</strong> si estás corrigiendo un error.
            </div>
          )}
        </section>
      )}

      {activeReminders.length > 0 && (
        <section>
          <div className="section-header">
            <h3 className="section-title">Próximos mantenimientos</h3>
            <span className="section-count">Toca para registrar cambio</span>
          </div>

          <div className="reminders-list">
            {activeReminders.map((rem) => (
              <button
                key={rem.record.id}
                type="button"
                className="reminder-card"
                onClick={() => {
                  setEditingRecord(null);
                  setPrefillCategory(rem.record.category || 'otro');
                  setRecordModalOpen(true);
                }}
              >
                <div className="reminder-top">
                  <span className="reminder-name">{rem.record.title}</span>
                  <span className={`status-badge ${rem.status}`}>{rem.badgeText}</span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${rem.status}`}
                    style={{ width: `${rem.pct}%` }}
                  />
                </div>
                <div className="reminder-meta">
                  <span>Último: {formatKm(rem.record.odometer)} km</span>
                  <span>Próximo: {formatKm(rem.targetKm)} km</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="section-header">
          <h3 className="section-title">Historial de cambios y repuestos</h3>
          <span className="section-count">{activeRecords.length} registros</span>
        </div>

        {activeRecords.length === 0 ? (
          <div className="empty-state">
            <Wrench size={26} style={{ opacity: 0.6 }} />
            <p>
              Aún no hay registros para <strong>{activeVehicle?.name}</strong>.
              <br />
              Toca el botón <strong>+ Agregar</strong> para anotar tu primer cambio de aceite,
              cauchos o repuesto.
            </p>
          </div>
        ) : (
          <div className="history-list">
            {activeRecords.map((rec) => {
              const diffKm = (activeVehicle?.odometer ?? 0) - rec.odometer;
              return (
                <button
                  key={rec.id}
                  type="button"
                  className="history-item"
                  onClick={() => {
                    setEditingRecord(rec);
                    setPrefillCategory(null);
                    setRecordModalOpen(true);
                  }}
                >
                  <div className="history-left">
                    <div className="history-icon">
                      <Wrench size={16} />
                    </div>
                    <div>
                      <p className="history-title">{rec.title}</p>
                      <p className="history-sub">
                        {formatDate(rec.date)}
                        {rec.intervalKm > 0 ? ` · Cada ${formatKm(rec.intervalKm)} km` : ''}
                      </p>
                      {rec.notes && <p className="history-notes">{rec.notes}</p>}
                    </div>
                  </div>

                  <div className="history-right">
                    <div className="history-km">{formatKm(rec.odometer)} km</div>
                    <div className="history-ago">
                      {diffKm > 0
                        ? `Hace ${formatKm(diffKm)} km`
                        : diffKm === 0
                          ? 'Odómetro actual'
                          : 'Adelantado'}
                    </div>
                    {rec.cost && <div className="history-cost">{rec.cost}</div>}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <button
        type="button"
        className="fab"
        onClick={() => {
          setEditingRecord(null);
          setPrefillCategory('aceite');
          setRecordModalOpen(true);
        }}
      >
        <Plus size={22} />
        <span>Agregar</span>
      </button>

      <RecordModal
        isOpen={recordModalOpen}
        onClose={() => {
          setRecordModalOpen(false);
          setEditingRecord(null);
          setPrefillCategory(null);
        }}
        onSave={handleSaveRecord}
        onDelete={handleDeleteRecord}
        vehicle={activeVehicle}
        initialRecord={editingRecord}
        prefillCategory={prefillCategory}
      />

      <VehicleModal
        isOpen={vehicleModalOpen}
        onClose={() => {
          setVehicleModalOpen(false);
          setEditingVehicle(null);
        }}
        onSave={handleSaveVehicle}
        onDelete={handleDeleteVehicle}
        initialVehicle={editingVehicle}
        canDelete={db.vehicles.length > 1}
      />

      <BackupModal
        isOpen={backupModalOpen}
        onClose={() => setBackupModalOpen(false)}
        db={db}
        onExport={handleExportBackup}
        onRestore={handleRestoreBackup}
      />

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
