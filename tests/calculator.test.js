import { describe, expect, it } from 'vitest'
import { calculationReducer, hasCalculationChanges, initialCalculation } from '../src/features/calculator/useCalculator.js'
import { evaluateCalculation } from '../src/features/economics/calculations.js'
import { createQuote } from '../src/utils/clipboard.js'

describe('Flujo de la calculadora', () => {
  it('agrega, edita y elimina componentes de forma independiente', () => {
    const initial = initialCalculation()
    const added = calculationReducer(initial, { type: 'add', id: 7 })
    const edited = calculationReducer(added, { type: 'cost', id: 7, field: 'amount', value: '200' })
    expect(edited.costs).toHaveLength(2)
    expect(edited.costs[0]).toBe(initial.costs[0])
    expect(edited.costs[1].amount).toBe('200')
    expect(calculationReducer(edited, { type: 'remove', id: 0 }).costs.map((cost) => cost.id)).toEqual([7])
  })

  it('conserva ambos datos al alternar modalidades', () => {
    let state = { ...initialCalculation(), mode: 'suggested', margin: '50', manualPrice: '400' }
    state.costs[0].amount = '100'
    expect(evaluateCalculation(state).sale.grossUnit.toFixed()).toBe('200')
    state = calculationReducer(state, { type: 'field', field: 'mode', value: 'manual' })
    expect(evaluateCalculation(state).sale.grossUnit.toFixed()).toBe('400')
    state = calculationReducer(state, { type: 'field', field: 'mode', value: 'suggested' })
    expect(state.manualPrice).toBe('400')
    expect(evaluateCalculation(state).sale.grossUnit.toFixed()).toBe('200')
  })

  it('detecta cambios y restablece todos los valores iniciales', () => {
    const original = initialCalculation()
    let state = { ...original, name: 'Pedido', quantity: '3', margin: '50', manualPrice: '400', discount: '10', advance: '0', mode: 'manual' }
    state = calculationReducer(state, { type: 'add', id: 8 })
    expect(hasCalculationChanges(original)).toBe(false)
    expect(hasCalculationChanges(state)).toBe(true)
    expect(calculationReducer(state, { type: 'reset' })).toEqual(original)
    expect(evaluateCalculation(original).sale).toBeNull()
  })

  it('genera un presupuesto con descuento y sin información financiera interna', () => {
    const state = { ...initialCalculation(), mode: 'manual', quantity: '50', manualPrice: '2.500', discount: '10' }
    state.costs[0].amount = '1.300'
    const quote = createQuote('Vasos personalizados', evaluateCalculation(state)).replaceAll('\u00a0', ' ')
    expect(quote).toBe([
      'Vasos personalizados', '', 'Cantidad: 50 unidades',
      'Precio por unidad antes del descuento: $ 2.500,00', 'Subtotal: $ 125.000,00',
      'Descuento (10%): $ 12.500,00', 'Precio por unidad: $ 2.250,00', 'Total: $ 112.500,00',
      '', 'Anticipo (50%): $ 56.250,00', 'Saldo: $ 56.250,00',
    ].join('\n'))
    expect(quote).not.toMatch(/costos?|ganancia|margen|markup|1\.300/i)
  })

  it('bloquea un presupuesto incompleto y permite omitir nombre y descuento', () => {
    const state = { ...initialCalculation(), mode: 'manual', manualPrice: '100', discount: '' }
    expect(createQuote('', evaluateCalculation(state))).toBe('')
    state.costs[0].amount = '80'
    const quote = createQuote('', evaluateCalculation(state))
    expect(quote).toMatch(/^Presupuesto\n\nCantidad: 1 unidad\n/)
    expect(quote).not.toContain('Descuento')
  })
})
