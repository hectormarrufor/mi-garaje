import React, { useEffect, useState } from 'react';
import { Bike, Car, Trash2, Truck, X } from 'lucide-react';

const VEHICLE_TYPES = [
  { id: 'moto', label: 'Moto', Icon: Bike },
  { id: 'carro', label: 'Carro', Icon: Car },
  { id: 'camioneta', label: 'Camioneta', Icon: Truck },
];

export default function VehicleModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  initialVehicle = null,
  canDelete = true,
}) {
  const isEdit = Boolean(initialVehicle);
  const [name, setName] = useState('');
  const [type, setType] = useState('carro');
  const [subtitle, setSubtitle] = useState('');
  const [odometer, setOdometer] = useState('0');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setConfirmDelete(false);
    if (initialVehicle) {
      setName(initialVehicle.name || '');
      setType(initialVehicle.type || 'carro');
      setSubtitle(initialVehicle.subtitle || '');
      setOdometer(String(initialVehicle.odometer ?? 0));
    } else {
      setName('');
      setType('carro');
      setSubtitle('');
      setOdometer('0');
    }
  }, [isOpen, initialVehicle]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    onSave({
      id: initialVehicle?.id || `veh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      type,
      subtitle: subtitle.trim(),
      odometer: Math.max(0, Math.round(Number(odometer) || 0)),
      createdAt: initialVehicle?.createdAt || new Date().toISOString(),
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? 'Editar vehículo' : 'Nuevo vehículo'}</h2>
          <button type="button" className="ghost-icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <label className="field">
            <span className="field-label">Nombre</span>
            <input
              className="input"
              type="text"
              placeholder="Ej: Corsa, Hilux, Bera..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>

          <div className="field">
            <span className="field-label">Tipo</span>
            <div className="type-selector">
              {VEHICLE_TYPES.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={`type-option ${type === id ? 'active' : ''}`}
                  onClick={() => setType(id)}
                >
                  <Icon size={20} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="field-row">
            <label className="field">
              <span className="field-label">Detalle / Placa (opcional)</span>
              <input
                className="input"
                type="text"
                placeholder="Ej: 2012 · Blanco"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Odómetro actual (km)</span>
              <input
                className="input"
                type="number"
                inputMode="numeric"
                min="0"
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
              />
            </label>
          </div>

          {isEdit && canDelete && confirmDelete && (
            <div className="error-box">
              Se eliminará <strong>{initialVehicle.name}</strong> junto con todo su historial. Toca
              &ldquo;Confirmar borrado&rdquo; para continuar.
            </div>
          )}

          <div className="modal-actions">
            {isEdit && canDelete && !confirmDelete && (
              <button
                type="button"
                className="btn-danger"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 size={16} />
                Borrar
              </button>
            )}
            {isEdit && canDelete && confirmDelete && (
              <button
                type="button"
                className="btn-danger"
                onClick={() => onDelete(initialVehicle.id)}
              >
                Confirmar borrado
              </button>
            )}
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              {isEdit ? 'Guardar cambios' : 'Añadir vehículo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
