import { EconomicDecimal, validateCalculation } from './validations.js'

const zero = new EconomicDecimal(0)
const money = (value) => value.toDecimalPlaces(2)
const roundedPercent = (value) => value === null ? null : value.toDecimalPlaces(2)
const ratioPercent = (part, base) => base.isZero() ? null : part.div(base).times(100)

export function calculateCosts(quantity, costs) {
  const total = costs.reduce(
    (sum, { amount, type }) => sum.plus(type === 'unit' ? amount.times(quantity) : amount),
    zero,
  )
  return { total, unit: total.div(quantity) }
}

export function calculateSuggestedPrice(unitCost, targetMargin) {
  if (unitCost.isZero()) return null
  return unitCost.div(new EconomicDecimal(1).minus(targetMargin.div(100)))
    .toDecimalPlaces(2, EconomicDecimal.ROUND_CEIL)
}

export function calculateSales(quantity, price, discount) {
  const gross = price.times(quantity)
  const reduction = gross.times(discount).div(100)
  return { gross, reduction, unit: price, net: gross.minus(reduction) }
}

export function calculatePayments(netAmount, advancePercent) {
  const net = money(netAmount)
  const advance = money(net.times(advancePercent).div(100))
  return { advance, balance: net.minus(advance) }
}

export function evaluateCalculation(state) {
  const fields = validateCalculation(state)
  const quantity = fields.quantity.value
  const knownCosts = state.costs.flatMap(({ type }, index) => {
    const amount = fields.costs[index].value
    return amount === null ? [] : [{ type, amount }]
  })
  const costsComplete = state.costs.length > 0 && knownCosts.length === state.costs.length
  const costs = quantity && knownCosts.length ? calculateCosts(quantity, knownCosts) : null
  const suggested = state.mode === 'suggested'
  const margin = fields.margin.value
  const zeroCost = costsComplete && Boolean(costs?.total.isZero())
  const price = suggested
    ? costsComplete && costs && margin ? calculateSuggestedPrice(costs.unit, margin) : null
    : fields.manualPrice.value
  const discount = fields.discount.value ?? zero
  const sale = price !== null && quantity && !fields.discount.error
    ? calculateSales(quantity, price, discount)
    : null
  const payments = sale && fields.advance.value ? calculatePayments(sale.net, fields.advance.value) : null
  const profit = costsComplete && costs && sale ? sale.net.minus(costs.total) : null
  const saleMargin = profit === null ? null : ratioPercent(profit, sale.net)
  const markup = profit === null ? null : ratioPercent(profit, costs.total)
  const belowTarget = suggested && profit !== null && discount.gt(0)
    && (sale.net.isZero() ? costs.total.gt(0) : profit.times(100).lt(sale.net.times(margin)))
  const costShare = profit !== null && sale.net.gt(0) && profit.gte(0)
    ? ratioPercent(costs.total, sale.net).toNumber()
    : null

  return {
    fields,
    costsComplete,
    zeroCost,
    belowTarget,
    costShare,
    status: profit === null ? null : profit.lt(0) ? 'loss' : profit.isZero() ? 'balanced' : 'profit',
    costs: costs && { total: money(costs.total), unit: money(costs.unit) },
    sale: sale && {
      grossUnit: money(sale.unit),
      gross: money(sale.gross),
      discount: money(sale.reduction),
      netUnit: money(sale.net.div(quantity)),
      net: money(sale.net),
    },
    payments,
    profit: profit === null ? null : {
      total: money(profit),
      unit: money(profit.div(quantity)),
      margin: roundedPercent(saleMargin),
      markup: roundedPercent(markup),
    },
    canCopy: Boolean(profit !== null && payments),
  }
}
