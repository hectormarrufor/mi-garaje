export const INITIAL_VEHICLES = [
  {
    id: 'veh-moto',
    name: 'Moto',
    type: 'moto',
    subtitle: '',
    odometer: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'veh-ibiza',
    name: 'Ibiza',
    type: 'carro',
    subtitle: 'SEAT Ibiza',
    odometer: 0,
    createdAt: '2026-01-01T00:00:01.000Z',
  },
  {
    id: 'veh-trailblazer',
    name: 'Trailblazer',
    type: 'camioneta',
    subtitle: 'Chevrolet TrailBlazer',
    odometer: 0,
    createdAt: '2026-01-01T00:00:02.000Z',
  },
  {
    id: 'veh-optra',
    name: 'Optra',
    type: 'carro',
    subtitle: 'Chevrolet Optra',
    odometer: 0,
    createdAt: '2026-01-01T00:00:03.000Z',
  },
];

export const MAINTENANCE_CATEGORIES = [
  {
    id: 'aceite',
    label: 'Cambio de aceite',
    shortLabel: 'Aceite',
    defaultIntervalKm: { moto: 2000, carro: 5000, camioneta: 5000 },
  },
  {
    id: 'filtro_aceite',
    label: 'Filtro de aceite',
    shortLabel: 'Filtro aceite',
    defaultIntervalKm: { moto: 5000, carro: 5000, camioneta: 5000 },
  },
  {
    id: 'filtro_aire',
    label: 'Filtro de aire',
    shortLabel: 'Filtro aire',
    defaultIntervalKm: { moto: 10000, carro: 10000, camioneta: 10000 },
  },
  {
    id: 'cauchos',
    label: 'Cauchos',
    shortLabel: 'Cauchos',
    defaultIntervalKm: { moto: 20000, carro: 40000, camioneta: 40000 },
  },
  {
    id: 'frenos',
    label: 'Frenos / Pastillas',
    shortLabel: 'Frenos',
    defaultIntervalKm: { moto: 15000, carro: 25000, camioneta: 25000 },
  },
  {
    id: 'correa',
    label: 'Correa / Cadena',
    shortLabel: 'Correa/Cadena',
    defaultIntervalKm: { moto: 15000, carro: 50000, camioneta: 50000 },
  },
  {
    id: 'bujias',
    label: 'Bujías',
    shortLabel: 'Bujías',
    defaultIntervalKm: { moto: 15000, carro: 20000, camioneta: 20000 },
  },
  {
    id: 'bateria',
    label: 'Batería',
    shortLabel: 'Batería',
    defaultIntervalKm: { moto: 0, carro: 0, camioneta: 0 },
  },
  {
    id: 'refrigerante',
    label: 'Refrigerante',
    shortLabel: 'Refrigerante',
    defaultIntervalKm: { moto: 30000, carro: 30000, camioneta: 30000 },
  },
  {
    id: 'caja',
    label: 'Aceite de caja',
    shortLabel: 'Caja',
    defaultIntervalKm: { moto: 40000, carro: 40000, camioneta: 40000 },
  },
  {
    id: 'otro',
    label: 'Repuesto / Otro',
    shortLabel: 'Otro',
    defaultIntervalKm: { moto: 0, carro: 0, camioneta: 0 },
  },
];

export function getSuggestedIntervalKm(categoryId, vehicleType = 'carro') {
  const cat = MAINTENANCE_CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return 0;
  return cat.defaultIntervalKm[vehicleType] ?? cat.defaultIntervalKm.carro ?? 0;
}

export function getCategoryById(categoryId) {
  return (
    MAINTENANCE_CATEGORIES.find((c) => c.id === categoryId) ||
    MAINTENANCE_CATEGORIES[MAINTENANCE_CATEGORIES.length - 1]
  );
}
