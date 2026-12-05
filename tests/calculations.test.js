import { describe, expect, it } from 'vitest'
import { evaluateCalculation } from '../src/features/economics/calculations.js'
import { parseArgentineDecimal } from '../src/features/economics/validations.js'
import { initialCalculation } from '../src/features/calculator/useCalculator.js'
import { formatMoney } from '../src/utils/currency.js'

const cost = (amount, type = 'unit') => ({ amount, type })
const manual = (patch = {}) => ({
  ...initialCalculation(), mode: 'manual', costs: [cost('10.000')], manualPrice: '10.000', ...patch,
})
const recurring = (patch = {}) => manual({
  quantity: '50', costs: [cost('1.000'), cost('200'), cost('5.000', 'order')], manualPrice: '2.500', ...patch,
})
const asStrings = (group) => Object.fromEntries(Object.entries(group).map(([key, value]) => [key, value?.toFixed() ?? null]))

describe('Motor económico de LCDD', () => {
  it('combina costos por unidad y por pedido', () => {
    const result = evaluateCalculation(recurring())
    expect(asStrings(result.costs)).toEqual({ total: '65000', unit: '1300' })
    expect(asStrings(result.sale)).toEqual({ grossUnit: '2500', gross: '125000', discount: '0', netUnit: '2500', net: '125000' })
    expect(asStrings(result.profit)).toEqual({ total: '60000', unit: '1200', margin: '48', markup: '92.31' })
    expect(asStrings(result.payments)).toEqual({ advance: '62500', balance: '62500' })
    expect(result.costShare).toBe(52)
    expect(result.canCopy).toBe(true)
  })

  it('redondea el precio sugerido hacia arriba', () => {
    const result = evaluateCalculation({ ...initialCalculation(), mode: 'suggested', costs: [cost('1.000')], margin: '40' })
    expect(result.sale.grossUnit.toFixed(2)).toBe('1666.67')
    expect(result.profit.margin.toFixed(2)).toBe('40.00')
  })

  it('aplica el descuento a la venta bruta y calcula los pagos sobre la venta neta', () => {
    const result = evaluateCalculation(recurring({ discount: '10' }))
    expect(asStrings(result.sale)).toEqual({
      grossUnit: '2500', gross: '125000', discount: '12500', netUnit: '2250', net: '112500',
    })
    expect(asStrings(result.profit)).toEqual({ total: '47500', unit: '950', margin: '42.22', markup: '73.08' })
    expect(asStrings(result.payments)).toEqual({ advance: '56250', balance: '56250' })
  })

  it('conserva el precio sugerido bruto y detecta que el descuento reduce el margen objetivo', () => {
    const data = { ...initialCalculation(), mode: 'suggested', costs: [cost('1.000')], margin: '40' }
    expect(evaluateCalculation({ ...data, discount: '0' }).belowTarget).toBe(false)
    const discounted = evaluateCalculation({ ...data, discount: '10' })
    expect(discounted.sale.grossUnit.toFixed(2)).toBe('1666.67')
    expect(discounted.profit.margin.toFixed(2)).toBe('33.33')
    expect(discounted.belowTarget).toBe(true)
  })

  it('admite pérdidas y conserva los porcentajes negativos', () => {
    const result = evaluateCalculation(manual({ manualPrice: '8.000' }))
    expect(asStrings(result.profit)).toEqual({ total: '-2000', unit: '-2000', margin: '-25', markup: '-20' })
    expect(result.status).toBe('loss')
    expect(result.costShare).toBeNull()
    expect(result.canCopy).toBe(true)
  })

  it('detecta el punto de equilibrio', () => {
    const result = evaluateCalculation(manual())
    expect(result.profit.total.isZero()).toBe(true)
    expect(result.status).toBe('balanced')
    expect(result.costShare).toBe(100)
  })

  it.each(['0', '-2', '1,5', ''])('bloquea una cantidad inválida %j', (quantity) => {
    const result = evaluateCalculation(manual({ quantity }))
    expect(result.fields.quantity.error).toBeTruthy()
    expect(result.costs).toBeNull()
    expect(result.sale).toBeNull()
    expect(result.canCopy).toBe(false)
  })

  it.each(['-1', '1.25', ''])('conserva resultados parciales para un costo inválido o incompleto %j', (amount) => {
    const result = evaluateCalculation(manual({ costs: [cost('1.000'), cost(amount)] }))
    expect(result.costs.total.toFixed()).toBe('1000')
    expect(result.costsComplete).toBe(false)
    expect(result.profit).toBeNull()
    expect(result.canCopy).toBe(false)
  })

  it('distingue una lista vacía de un costo igual a cero', () => {
    const empty = evaluateCalculation(manual({ costs: [] }))
    expect(empty.costsComplete).toBe(false)
    expect(empty.costs).toBeNull()
    const free = evaluateCalculation(manual({ costs: [cost('0')] }))
    expect(free.costsComplete).toBe(true)
    expect(free.profit.markup).toBeNull()
    expect(free.profit.margin.toFixed()).toBe('100')
    expect(free.canCopy).toBe(true)
    const suggested = evaluateCalculation(manual({ mode: 'suggested', costs: [cost('0')], margin: '40' }))
    expect(suggested.zeroCost).toBe(true)
    expect(suggested.sale).toBeNull()
  })

  it.each([{ manualPrice: '0' }, { discount: '100' }])('omite el margen cuando la venta neta es cero: %j', (patch) => {
    const result = evaluateCalculation(manual(patch))
    expect(result.sale.net.isZero()).toBe(true)
    expect(result.payments.balance.isZero()).toBe(true)
    expect(result.profit.markup.toFixed()).toBe('-100')
    expect(result.profit.margin).toBeNull()
  })

  it.each(['100', '-1', '101'])('rechaza un margen inválido %s', (margin) => {
    const result = evaluateCalculation(manual({ mode: 'suggested', margin }))
    expect(result.fields.margin.error).toBeTruthy()
    expect(result.sale).toBeNull()
    expect(result.canCopy).toBe(false)
  })

  it.each([
    [{ manualPrice: '-1' }, 'manualPrice'],
    [{ discount: '101' }, 'discount'],
    [{ discount: '-1' }, 'discount'],
    [{ advance: '101' }, 'advance'],
    [{ advance: '-1' }, 'advance'],
    [{ advance: '' }, 'advance'],
  ])('bloquea la copia si hay un valor inválido: %j', (patch, field) => {
    const result = evaluateCalculation(manual(patch))
    expect(result.fields[field].error).toBeTruthy()
    expect(result.canCopy).toBe(false)
  })

  it.each([['0', '0', '10000'], ['100', '10000', '0']])(
    'admite un anticipo de %s%%',
    (advance, amount, balance) => {
      expect(asStrings(evaluateCalculation(manual({ advance })).payments)).toEqual({ advance: amount, balance })
    },
  )

  it('aplica HALF_UP a medio centavo y deja el resto exacto como saldo', () => {
    const { sale, payments } = evaluateCalculation(manual({ costs: [cost('0,02')], manualPrice: '0,03' }))
    expect(payments.advance.toFixed(2)).toBe('0.02')
    expect(payments.balance.toFixed(2)).toBe('0.01')
    expect(payments.advance.plus(payments.balance).eq(sale.net)).toBe(true)
  })

  it('usa el total neto monetario para el anticipo y el saldo', () => {
    const { sale, payments } = evaluateCalculation(manual({ manualPrice: '0,025' }))
    expect(sale.net.toFixed(2)).toBe('0.03')
    expect(asStrings(payments)).toEqual({ advance: '0.02', balance: '0.01' })
  })

  it('evita el redondeo prematuro del costo unitario equivalente', () => {
    const result = evaluateCalculation({
      ...initialCalculation(), mode: 'suggested', quantity: '3', costs: [cost('10', 'order')], margin: '50',
    })
    expect(result.costs.unit.toFixed(2)).toBe('3.33')
    expect(result.sale.grossUnit.toFixed(2)).toBe('6.67')
  })

  it('conserva la exactitud decimal en la suma de costos', () => {
    const result = evaluateCalculation(manual({ costs: [cost('0,1'), cost('0,2')], manualPrice: '0,3' }))
    expect(result.costs.total.toFixed(2)).toBe('0.30')
    expect(result.status).toBe('balanced')
  })
})

describe('Formato argentino', () => {
  it.each([['1.000', '1000'], ['125.000,50', '125000.5'], ['0,25', '0.25'], [' 2500 ', '2500']])('lee %s sin ambigüedad', (input, value) => {
    expect(parseArgentineDecimal(input).toFixed()).toBe(value)
  })

  it.each(['1.25', '1,', '1,2,3', '1,234.00', '2e4', 'Infinity', 'NaN'])('rechaza %s', (input) => {
    expect(parseArgentineDecimal(input)).toBeNull()
  })

  it('formatea el importe en ARS conservando centavos de importes grandes', () => {
    expect(formatMoney(parseArgentineDecimal('9.007.199.254.740.993,25'))).toBe('$\u00a09.007.199.254.740.993,25')
  })
})
