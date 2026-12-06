const policy = {
  id: 'FIN-POL-01',
  version: '1.0',
  status: 'provisional',
  evaluationPeriodDays: 60,
  defaultModalityId: 'retail',
  modalities: [
    { id: 'retail', label: 'Venta minorista', targetMargin: 60, minimumMargin: 50 },
    { id: 'medium-volume', label: 'Medio volumen', targetMargin: 55, minimumMargin: 45 },
    { id: 'high-volume', label: 'Gran volumen', targetMargin: 50, minimumMargin: 40 },
    { id: 'wholesale', label: 'Venta mayorista', targetMargin: 45, minimumMargin: 35 },
    { id: 'digital-services', label: 'Servicios digitales', targetMargin: 80, minimumMargin: 70 },
    { id: 'custom-work', label: 'Trabajo especial a medida', targetMargin: 70, minimumMargin: 60 },
  ],
}

export function validateCommercialMarginPolicy({ modalities, defaultModalityId }) {
  const ids = new Set()
  const isMargin = (value) => Number.isFinite(value) && value >= 0 && value < 100

  for (const { id, targetMargin, minimumMargin } of modalities) {
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) {
      throw new Error(`Identificador comercial inválido o duplicado: ${id}`)
    }
    if (!isMargin(targetMargin) || !isMargin(minimumMargin) || minimumMargin > targetMargin) {
      throw new Error(`Márgenes oficiales inválidos para la modalidad ${id}`)
    }
    ids.add(id)
  }

  if (!ids.has(defaultModalityId)) {
    throw new Error('La modalidad comercial predeterminada debe existir.')
  }
}

validateCommercialMarginPolicy(policy)
policy.modalities.forEach((modality) => Object.freeze(modality))
Object.freeze(policy.modalities)

export const COMMERCIAL_MARGIN_POLICY = Object.freeze(policy)

export function findCommercialModality(id) {
  return COMMERCIAL_MARGIN_POLICY.modalities.find((modality) => modality.id === id) ?? null
}
