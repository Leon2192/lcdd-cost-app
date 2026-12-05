const ars = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })
const number = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })
const integer = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0, useGrouping: 'always' })

// Intl accepts decimal strings directly and preserves cents even above Number.MAX_SAFE_INTEGER.
export const formatMoney = (value) => ars.format(value.toFixed(2))
export const moneyValue = (value) => value == null ? '—' : formatMoney(value)
export const formatNumber = (value) => number.format(typeof value === 'number' ? value : value.toFixed())
export const formatPercent = (value) => `${formatNumber(value)}%`
export const formatQuantity = (value) => integer.format(value.toFixed())
