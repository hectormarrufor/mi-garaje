import React, { useRef, useState } from 'react';
import { Download, Upload, X } from 'lucide-react';
import { parseBackupFile } from '../db/storage';

export default function BackupModal({ isOpen, onClose, db, onExport, onRestore }) {
  const fileInputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  if (!isOpen) return null;

  const handleExportClick = async () => {
    setError('');
    setExporting(true);
    try {
      await onExport();
    } catch (err) {
      setError(err?.message || 'No se pudo exportar el respaldo.');
    } finally {
      setExporting(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    try {
      const text = await file.text();
      const result = parseBackupFile(text);
      if (!result.valid) {
        setPreview(null);
        setError(result.error);
        return;
      }
      setPreview(result);
    } catch {
      setPreview(null);
      setError('No se pudo leer el archivo seleccionado.');
    }
  };

  const handleConfirmRestore = () => {
    if (!preview?.valid) return;
    onRestore(preview.data);
    setPreview(null);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Respaldo de base de datos</h2>
          <button type="button" className="ghost-icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <div className="info-box">
          Todos tus datos viven 100% en este teléfono. Actualmente tienes{' '}
          <strong>{db.vehicles.length} vehículos</strong> y{' '}
          <strong>{db.records.length} registros</strong> guardados.
          <br />
          <br />
          Para mudarte de teléfono: exporta el archivo <code>.json</code>, guárdalo en Drive o
          envíatelo por WhatsApp, e impórtalo en el teléfono nuevo.
        </div>

        {error && <div className="error-box">{error}</div>}

        <button
          type="button"
          className="btn-primary"
          onClick={handleExportClick}
          disabled={exporting}
          style={{ width: '100%' }}
        >
          <Download size={18} />
          {exporting ? 'Generando respaldo...' : 'Exportar respaldo (.json)'}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />

        <button
          type="button"
          className="btn-secondary"
          onClick={() => fileInputRef.current?.click()}
          style={{ width: '100%' }}
        >
          <Upload size={18} />
          Restaurar desde archivo (.json)
        </button>

        {preview?.valid && (
          <div className="info-box" style={{ borderColor: 'rgba(6, 182, 212, 0.45)' }}>
            <strong>Respaldo listo para restaurar:</strong>
            <br />• Vehículos: {preview.summary.vehiclesCount}
            <br />• Registros: {preview.summary.recordsCount}
            {preview.summary.exportedAt && (
              <>
                <br />• Fecha: {new Date(preview.summary.exportedAt).toLocaleString('es-VE')}
              </>
            )}
            <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPreview(null)}
                style={{ flex: 1 }}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={handleConfirmRestore}
                style={{ flex: 1 }}
              >
                Reemplazar datos
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
