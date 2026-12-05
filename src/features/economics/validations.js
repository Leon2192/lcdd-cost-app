import Decimal from 'decimal.js'
import { findCommercialModality } from './commercialMarginPolicy.js'

export const EconomicDecimal = Decimal.clone({ precision: 60, rounding: Decimal.ROUND_HALF_UP })

// Argentine notation uses dots only for grouped thousands and a comma for decimals.
export function parseArgentineDecimal(value) {
  const trimmed = value.trim()
  if (!/^-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(trimmed)) return null
  return new EconomicDecimal(trimmed.replaceAll('.', '').replace(',', '.'))
}

function check(value, message, accepts, required = '') {
  if (!value.trim()) return { value: null, error: required }
  const parsed = parseArgentineDecimal(value)
  if (parsed === null || !parsed.isFinite() || !accepts(parsed)) {
    return { value: null, error: message }
  }
  return { value: parsed, error: '' }
}

const nonNegative = (value) => value.gte(0)
const percentage = (value) => nonNegative(value) && value.lte(100)

export function validateCalculation(state) {
  const modality = findCommercialModality(state.commercialModalityId)
  return {
    commercialModality: {
      value: modality,
      error: modality ? '' : 'Seleccioná una modalidad comercial válida.',
    },
    quantity: check(
      state.quantity,
      'Ingresá una cantidad entera mayor que cero.',
      (value) => value.isInteger() && value.gt(0) && !state.quantity.includes(','),
      'Ingresá la cantidad de unidades.',
    ),
    costs: state.costs.map(({ amount }) =>
      check(amount, 'Ingresá un importe válido mayor o igual a cero.', nonNegative),
    ),
    margin: check(
      state.margin,
      'Ingresá un margen desde 0% y menor que 100%.',
      (value) => nonNegative(value) && value.lt(100),
    ),
    manualPrice: check(state.manualPrice, 'Ingresá un precio válido mayor o igual a cero.', nonNegative),
    discount: check(state.discount, 'Ingresá un descuento entre 0% y 100%.', percentage),
    advance: check(state.advance, 'Ingresá un anticipo entre 0% y 100%.', percentage, 'Ingresá el porcentaje de anticipo.'),
  }
}
