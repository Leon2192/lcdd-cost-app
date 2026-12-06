import { describe, expect, it } from 'vitest'
import { calculationReducer, initialCalculation } from '../src/features/calculator/useCalculator.js'
import { evaluateCalculation } from '../src/features/economics/calculations.js'
import {
  COMMERCIAL_MARGIN_POLICY,
  validateCommercialMarginPolicy,
} from '../src/features/economics/commercialMarginPolicy.js'
import { createQuote } from '../src/utils/clipboard.js'

const quote = (patch = {}) => ({
  ...initialCalculation(),
  costs: [{ id: 0, name: 'Producto', type: 'unit', amount: '100.000' }],
  ...patch,
})

const cases = [
  {
    id: 'retail', label: 'Venta minorista', margins: [60, 50],
    mathematical: ['250000.000000000000', '200000.000000000000'],
    conventional: ['250000.00', '200000.00'], applied: ['250000.00', '200000.00'],
  },
  {
    id: 'medium-volume', label: 'Medio volumen', margins: [55, 45],
    mathematical: ['222222.222222222222', '181818.181818181818'],
    conventional: ['222222.22', '181818.18'], applied: ['222222.23', '181818.19'],
  },
  {
    id: 'high-volume', label: 'Gran volumen', margins: [50, 40],
    mathematical: ['200000.000000000000', '166666.666666666667'],
    conventional: ['200000.00', '166666.67'], applied: ['200000.00', '166666.67'],
  },
  {
    id: 'wholesale', label: 'Venta mayorista', margins: [45, 35],
    mathematical: ['181818.181818181818', '153846.153846153846'],
    conventional: ['181818.18', '153846.15'], applied: ['181818.19', '153846.16'],
  },
  {
    id: 'digital-services', label: 'Servicios digitales', margins: [80, 70],
    mathematical: ['500000.000000000000', '333333.333333333333'],
    conventional: ['500000.00', '333333.33'], applied: ['500000.00', '333333.34'],
  },
  {
    id: 'custom-work', label: 'Trabajo especial a medida', margins: [70, 60],
    mathematical: ['333333.333333333333', '250000.000000000000'],
    conventional: ['333333.33', '250000.00'], applied: ['333333.34', '250000.00'],
  },
]

describe('Configuración FIN-POL-01 V1.0', () => {
  it('usa Venta minorista y el margen oficial al iniciar y reiniciar', () => {
    expect(COMMERCIAL_MARGIN_POLICY).toMatchObject({
      id: 'FIN-POL-01', version: '1.0', status: 'provisional', evaluationPeriodDays: 60,
    })
    expect(COMMERCIAL_MARGIN_POLICY.modalities.map(({ id }) => id)).toEqual(cases.map(({ id }) => id))
    const initial = initialCalculation()
    expect(initial).toMatchObject({ commercialModalityId: 'retail', mode: 'policy', margin: '' })
    expect(calculationReducer(quote({ commercialModalityId: 'wholesale', mode: 'manual' }), { type: 'reset' })).toEqual(initial)
    expect(evaluateCalculation(quote()).sale.gross.toFixed(2)).toBe('250000.00')
  })

  it.each([
    { id: 'retail', targetMargin: 50, minimumMargin: 40 },
    { id: 'x', targetMargin: 100, minimumMargin: 40 },
    { id: 'x', targetMargin: 40, minimumMargin: -1 },
    { id: 'x', targetMargin: 40, minimumMargin: 41 },
    { id: 'x', targetMargin: Infinity, minimumMargin: 30 },
    { id: 'x', targetMargin: NaN, minimumMargin: 30 },
  ])('rechaza una política con una modalidad inválida: %j', (invalid) => {
    const modalities = [...COMMERCIAL_MARGIN_POLICY.modalities, invalid]
    expect(() => validateCommercialMarginPolicy({ ...COMMERCIAL_MARGIN_POLICY, modalities })).toThrow()
  })

  it('rechaza una configuración con predeterminado inexistente y una cotización con modalidad inválida', () => {
    expect(() => validateCommercialMarginPolicy({ ...COMMERCIAL_MARGIN_POLICY, defaultModalityId: 'missing' })).toThrow()
    const result = evaluateCalculation(quote({ commercialModalityId: 'missing', mode: 'manual', manualPrice: '250.000' }))
    expect(result.fields.commercialModality.error).toBeTruthy()
    expect(result.commercial).toEqual({ status: null, references: null, marginUpperBound: null })
    expect(result.canCopy).toBe(false)
  })

  it.each(cases)('calcula las referencias matemáticas y comerciales de $label', ({ id, label, margins, mathematical, conventional, applied }) => {
    const { fields, commercial, sale } = evaluateCalculation(quote({ commercialModalityId: id }))
    const { target, minimum } = commercial.references
    expect(fields.commercialModality.value).toMatchObject({ label, targetMargin: margins[0], minimumMargin: margins[1] })
    expect([target, minimum].map((reference) => reference.mathematicalTotal.toFixed(12))).toEqual(mathematical)
    expect([target, minimum].map((reference) => reference.mathematicalTotal.toFixed(2))).toEqual(conventional)
    expect([target, minimum].map((reference) => reference.total.toFixed(2))).toEqual(applied)
    expect(sale.gross.toFixed(2)).toBe(applied[0])
    expect(commercial.status).toBe('TARGET_REACHED')
    const minimumOffer = evaluateCalculation(quote({
      commercialModalityId: id, mode: 'manual', manualPrice: applied[1].replace('.', ','),
    }))
    expect(minimumOffer.commercial.status).toBe('NEGOTIATION')
  })
})

describe('Evaluación comercial sobre la venta neta', () => {
  it.each([
    ['250.000', '150000', '60.00', 'TARGET_REACHED'],
    ['300.000', '200000', '66.67', 'TARGET_REACHED'],
    ['225.000', '125000', '55.56', 'NEGOTIATION'],
    ['200.000', '100000', '50.00', 'NEGOTIATION'],
    ['180.000', '80000', '44.44', 'FINANCIAL_EXCEPTION'],
    ['80.000', '-20000', '-25.00', 'FINANCIAL_EXCEPTION'],
    ['199.999,99', '99999.99', '50.00', 'FINANCIAL_EXCEPTION'],
    ['249.999,99', '149999.99', '60.00', 'NEGOTIATION'],
  ])('clasifica un precio manual de %s al margen efectivo', (manualPrice, gain, margin, status) => {
    const result = evaluateCalculation(quote({ mode: 'manual', manualPrice }))
    expect(result.profit.total.toFixed()).toBe(gain)
    expect(result.profit.margin.toFixed(2)).toBe(margin)
    expect(result.commercial.status).toBe(status)
    expect(result.canCopy).toBe(true)
    if (manualPrice === '80.000') expect(result.status).toBe('loss')
    if (manualPrice === '199.999,99') expect(result.commercial.marginUpperBound.toFixed()).toBe('50')
    if (manualPrice === '249.999,99') expect(result.commercial.marginUpperBound.toFixed()).toBe('60')
  })

  it.each([
    ['10', '225000', '125000', '55.56', 'NEGOTIATION'],
    ['20', '200000', '100000', '50.00', 'NEGOTIATION'],
    ['25', '187500', '87500', '46.67', 'FINANCIAL_EXCEPTION'],
    ['100', '0', '-100000', null, null],
  ])('evalúa el descuento aplicado de %s%%', (discount, net, gain, margin, status) => {
    const result = evaluateCalculation(quote({ discount }))
    expect(result.commercial.references.maximumDiscount.toFixed()).toBe('20')
    expect(result.sale.net.toFixed()).toBe(net)
    expect(result.profit.total.toFixed()).toBe(gain)
    expect(result.profit.margin?.toFixed(2) ?? null).toBe(margin)
    expect(result.commercial.status).toBe(status)
    if (discount === '100') expect(result.status).toBe('loss')
  })

  it.each([
    ['55', '222222.23', 'NEGOTIATION'],
    ['45', '181818.19', 'FINANCIAL_EXCEPTION'],
    ['65', '285714.29', 'TARGET_REACHED'],
  ])('conserva referencias oficiales al aplicar un margen personalizado de %s%%', (margin, price, status) => {
    const result = evaluateCalculation(quote({ mode: 'suggested', margin }))
    expect(result.sale.gross.toFixed(2)).toBe(price)
    expect(result.commercial.status).toBe(status)
    expect(result.commercial.references.target.total.toFixed()).toBe('250000')
    expect(result.commercial.references.minimum.total.toFixed()).toBe('200000')
    expect(result.commercial.references.maximumDiscount.toFixed()).toBe('20')
  })

  it('combina costos unitarios y comunes una vez, y calcula referencias unitarias y totales coherentes', () => {
    const state = quote({
      quantity: '3',
      costs: [{ amount: '30.000', type: 'unit' }, { amount: '10.000', type: 'order' }],
    })
    const { commercial, costs, sale, payments } = evaluateCalculation(state)
    expect(costs.total.toFixed()).toBe('100000')
    expect(commercial.references.target.unit.toFixed(2)).toBe('83333.34')
    expect(commercial.references.target.total.toFixed(2)).toBe('250000.02')
    expect(commercial.references.minimum.unit.toFixed(2)).toBe('66666.67')
    expect(commercial.references.minimum.total.toFixed(2)).toBe('200000.01')
    expect(sale.grossUnit.times(3).eq(sale.gross)).toBe(true)
    expect(sale.gross.eq(commercial.references.target.total)).toBe(true)
    expect(payments.advance.plus(payments.balance).eq(sale.net)).toBe(true)

    const updated = evaluateCalculation({ ...state, quantity: '4' })
    expect(updated.costs.total.toFixed()).toBe('130000')
    expect(updated.sale.gross.toFixed()).toBe('325000')
  })

  it('retiene margen y precio editados al cambiar la modalidad y permite volver a la política', () => {
    const change = (state, field, value) => calculationReducer(state, { type: 'field', field, value })
    let state = quote({ mode: 'suggested', margin: '55', manualPrice: '180.000' })
    state = change(state, 'commercialModalityId', 'wholesale')
    expect(evaluateCalculation(state).sale.gross.toFixed(2)).toBe('222222.23')
    expect(evaluateCalculation(state).commercial.status).toBe('TARGET_REACHED')
    state = change(state, 'mode', 'manual')
    expect(evaluateCalculation(state).commercial.status).toBe('NEGOTIATION')
    state = change(state, 'commercialModalityId', 'retail')
    expect(evaluateCalculation(state).commercial.status).toBe('FINANCIAL_EXCEPTION')
    expect(evaluateCalculation(state).sale.gross.toFixed()).toBe('180000')
    state = change(state, 'mode', 'policy')
    expect(evaluateCalculation(state).sale.gross.toFixed()).toBe('250000')
    expect(state).toMatchObject({ margin: '55', manualPrice: '180.000' })
  })

  it('mantiene en estado neutro los costos incompletos o el precio inválido', () => {
    const incomplete = evaluateCalculation(quote({ mode: 'manual', manualPrice: '250.000', costs: [{ amount: '', type: 'unit' }] }))
    expect(incomplete.commercial.references).toBeNull()
    expect(incomplete.commercial.status).toBeNull()
    const invalid = evaluateCalculation(quote({ mode: 'manual', manualPrice: 'Infinity' }))
    expect(invalid.commercial.references).not.toBeNull()
    expect(invalid.commercial.status).toBeNull()
    expect(invalid.canCopy).toBe(false)
  })

  it('distingue costo cero, venta cero y pérdida calculable', () => {
    const state = quote({ costs: [{ amount: '0', type: 'order' }] })
    const automatic = evaluateCalculation(state)
    expect(automatic).toMatchObject({ zeroCost: true, sale: null, commercial: { references: null, status: null } })
    const manual = evaluateCalculation({ ...state, mode: 'manual', manualPrice: '50' })
    expect(manual.commercial.status).toBe('TARGET_REACHED')
    expect(manual.profit.margin.toFixed()).toBe('100')
    const zeroSale = evaluateCalculation(quote({ mode: 'manual', manualPrice: '0' }))
    expect(zeroSale.commercial.status).toBeNull()
    expect(zeroSale.profit.margin).toBeNull()
    expect(zeroSale.status).toBe('loss')
  })

  it('mantiene la clasificación y las referencias fuera del presupuesto del cliente', () => {
    const result = evaluateCalculation(quote({ mode: 'manual', manualPrice: '190.000', discount: '5' }))
    expect(result.commercial.status).toBe('FINANCIAL_EXCEPTION')
    const budget = createQuote('Pedido de muestra', result).replaceAll('\u00a0', ' ')
    expect(budget).toContain('Total: $ 180.500,00')
    expect(budget).not.toMatch(/250\.000|200\.000|FIN-POL|minorista|margen|markup|costo|ganancia|excepción|Dirección|negociación/i)
  })
})
