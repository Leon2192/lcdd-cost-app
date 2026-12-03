import { formatMoney, formatQuantity } from './currency.js'

const quotePercent = (value) => `${value.toFixed().replace('.', ',')}%`

export function createQuote(name, result) {
  if (!result.canCopy) return ''
  const { sale, payments, fields } = result
  const quantity = fields.quantity.value
  const lines = [
    name.trim() || 'Presupuesto',
    '',
    `Cantidad: ${formatQuantity(quantity)} ${quantity.eq(1) ? 'unidad' : 'unidades'}`,
  ]

  if (fields.discount.value?.gt(0)) {
    lines.push(
      `Precio por unidad antes del descuento: ${formatMoney(sale.grossUnit)}`,
      `Subtotal: ${formatMoney(sale.gross)}`,
      `Descuento (${quotePercent(fields.discount.value)}): ${formatMoney(sale.discount)}`,
    )
  }

  return lines.concat(
    `Precio por unidad: ${formatMoney(sale.netUnit)}`,
    `Total: ${formatMoney(sale.net)}`,
    '',
    `Anticipo (${quotePercent(fields.advance.value)}): ${formatMoney(payments.advance)}`,
    `Saldo: ${formatMoney(payments.balance)}`,
  ).join('\n')
}
