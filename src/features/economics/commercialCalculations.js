import { EconomicDecimal } from './validations.js'

const hundred = new EconomicDecimal(100)

export const COMMERCIAL_STATUS = Object.freeze({
  TARGET_REACHED: 'TARGET_REACHED',
  NEGOTIATION: 'NEGOTIATION',
  FINANCIAL_EXCEPTION: 'FINANCIAL_EXCEPTION',
})

export function priceAtMargin(cost, margin, quantity = 1) {
  return cost.times(hundred).div(hundred.minus(margin).times(quantity))
}

export function roundCommercialPrice(price) {
  return price.toDecimalPlaces(2, EconomicDecimal.ROUND_CEIL)
}

export function calculateCommercialReferences(totalCost, quantity, modality) {
  if (!modality || !totalCost || totalCost.isZero()) return null
  const { targetMargin, minimumMargin } = modality

  function reference(margin) {
    const mathematicalTotal = priceAtMargin(totalCost, margin)
    const unit = roundCommercialPrice(priceAtMargin(totalCost, margin, quantity))
    return { mathematicalTotal, unit, total: unit.times(quantity) }
  }

  const target = reference(targetMargin)
  const minimum = reference(minimumMargin)
  const maximumDiscount = hundred.minus(minimum.mathematicalTotal.div(target.mathematicalTotal).times(hundred))
  return { target, minimum, maximumDiscount }
}

// Compare the products before any division or display rounding.
export function meetsMargin(net, profit, margin) {
  return profit.times(hundred).gte(net.times(margin))
}

export function classifyCommercialMargin(net, profit, modality) {
  if (!net || net.lte(0) || profit === null || !modality) return null
  if (meetsMargin(net, profit, modality.targetMargin)) return COMMERCIAL_STATUS.TARGET_REACHED
  if (meetsMargin(net, profit, modality.minimumMargin)) return COMMERCIAL_STATUS.NEGOTIATION
  return COMMERCIAL_STATUS.FINANCIAL_EXCEPTION
}
