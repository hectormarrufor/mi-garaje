import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { MAINTENANCE_CATEGORIES, getSuggestedIntervalKm } from '../db/presets';

export default function RecordModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  vehicle,
  initialRecord = null,
  prefillCategory = null,
}) {
  const isEdit = Boolean(initialRecord);
  const currentOdometer = vehicle?.odometer ?? 0;

  const [category, setCategory] = useState('aceite');
  const [title, setTitle] = useState('Cambio de aceite');
  const [odometer, setOdometer] = useState(String(currentOdometer));
  const [updateVehicleOdometer, setUpdateVehicleOdometer] = useState(true);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [intervalKm, setIntervalKm] = useState('5000');
  const [cost, setCost] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setConfirmDelete(false);

    if (initialRecord) {
      setCategory(initialRecord.category || 'otro');
      setTitle(initialRecord.title || '');
      setOdometer(String(initialRecord.odometer ?? currentOdometer));
      setUpdateVehicleOdometer(false);
      setDate(initialRecord.date || new Date().toISOString().slice(0, 10));
      setIntervalKm(initialRecord.intervalKm ? String(initialRecord.intervalKm) : '');
      setCost(initialRecord.cost || '');
      setNotes(initialRecord.notes || '');
      return;
    }

    const catId = prefillCategory || 'aceite';
    const cat = MAINTENANCE_CATEGORIES.find((c) => c.id === catId) || MAINTENANCE_CATEGORIES[0];
    const suggested = getSuggestedIntervalKm(cat.id, vehicle?.type);
    setCategory(cat.id);
    setTitle(cat.id === 'otro' ? '' : cat.label);
    setOdometer(String(currentOdometer));
    setUpdateVehicleOdometer(true);
    setDate(new Date().toISOString().slice(0, 10));
    setIntervalKm(suggested > 0 ? String(suggested) : '');
    setCost('');
    setNotes('');
  }, [isOpen, initialRecord, prefillCategory, currentOdometer, vehicle?.type]);

  if (!isOpen || !vehicle) return null;

  const parsedOdometer = Math.max(0, Math.round(Number(odometer) || 0));
  const showUpdateOdometerOption = parsedOdometer > currentOdometer;

  const handleSelectCategory = (cat) => {
    setCategory(cat.id);
    if (!isEdit) {
      setTitle(cat.id === 'otro' ? '' : cat.label);
      const suggested = getSuggestedIntervalKm(cat.id, vehicle.type);
      setIntervalKm(suggested > 0 ? String(suggested) : '');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim() || 'Mantenimiento';
    const cleanInterval = Math.max(0, Math.round(Number(intervalKm) || 0));

    onSave(
      {
        id: initialRecord?.id || `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        vehicleId: vehicle.id,
        category,
        title: cleanTitle,
        odometer: parsedOdometer,
        date: date || new Date().toISOString().slice(0, 10),
        intervalKm: cleanInterval,
        cost: cost.trim(),
        notes: notes.trim(),
        createdAt: initialRecord?.createdAt || new Date().toISOString(),
      },
      showUpdateOdometerOption && updateVehicleOdometer ? parsedOdometer : null
    );
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {isEdit ? 'Editar registro' : `Agregar a ${vehicle.name}`}
          </h2>
          <button type="button" className="ghost-icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="field">
            <span className="field-label">Tipo rápido</span>
            <div className="chips-grid">
              {MAINTENANCE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`chip ${category === cat.id ? 'active' : ''}`}
                  onClick={() => handleSelectCategory(cat)}
                >
                  {cat.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <label className="field">
            <span className="field-label">Repuesto o cambio</span>
            <input
              className="input"
              type="text"
              placeholder="Ej: Aceite 20W50, Cauchos delanteros..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </label>

          <div className="field-row">
            <label className="field">
              <span className="field-label">Odómetro del cambio (km)</span>
              <input
                className="input"
                type="number"
                inputMode="numeric"
                min="0"
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                required
              />
            </label>

            <label className="field">
              <span className="field-label">Fecha</span>
              <input
                className="input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
          </div>

          {showUpdateOdometerOption && (
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={updateVehicleOdometer}
                onChange={(e) => setUpdateVehicleOdometer(e.target.checked)}
              />
              <span>
                Actualizar odómetro actual de {vehicle.name} a{' '}
                <strong>{parsedOdometer.toLocaleString('es-VE')} km</strong>
              </span>
            </label>
          )}

          <div className="field-row">
            <label className="field">
              <span className="field-label">Recordar cada (km, opcional)</span>
              <input
                className="input"
                type="number"
                inputMode="numeric"
                min="0"
                placeholder="Ej: 5000"
                value={intervalKm}
                onChange={(e) => setIntervalKm(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Costo (opcional)</span>
              <input
                className="input"
                type="text"
                placeholder="Ej: $35"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
              />
            </label>
          </div>

          <label className="field">
            <span className="field-label">Notas (marca, medida, taller)</span>
            <textarea
              className="textarea"
              placeholder="Opcional..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>

          <div className="modal-actions">
            {isEdit && !confirmDelete && (
              <button
                type="button"
                className="btn-danger"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 size={16} />
                Borrar
              </button>
            )}
            {isEdit && confirmDelete && (
              <button
                type="button"
                className="btn-danger"
                onClick={() => onDelete(initialRecord.id)}
              >
                Confirmar borrado
              </button>
            )}
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              {isEdit ? 'Guardar cambios' : 'Guardar registro'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
