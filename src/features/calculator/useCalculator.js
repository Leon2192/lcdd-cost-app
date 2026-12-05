import { useReducer, useRef } from 'react'
import { COMMERCIAL_MARGIN_POLICY } from '../economics/commercialMarginPolicy.js'

export function initialCalculation() {
  return {
    name: '',
    quantity: '1',
    costs: [{ id: 0, name: 'Costo del producto', amount: '', type: 'unit' }],
    commercialModalityId: COMMERCIAL_MARGIN_POLICY.defaultModalityId,
    mode: 'policy',
    margin: '',
    manualPrice: '',
    discount: '0',
    advance: '50',
  }
}

export function calculationReducer(state, action) {
  switch (action.type) {
    case 'field':
      return { ...state, [action.field]: action.value }
    case 'add':
      return {
        ...state,
        costs: [...state.costs, { id: action.id, name: '', amount: '', type: 'unit' }],
      }
    case 'cost':
      return {
        ...state,
        costs: state.costs.map((cost) => cost.id === action.id
          ? { ...cost, [action.field]: action.value }
          : cost),
      }
    case 'remove':
      return { ...state, costs: state.costs.filter((cost) => cost.id !== action.id) }
    case 'reset':
      return initialCalculation()
    default:
      return state
  }
}

export function hasCalculationChanges(state) {
  const defaults = initialCalculation()
  const { costs, ...fields } = state
  return Object.keys(fields).some((key) => fields[key] !== defaults[key])
    || costs.length !== 1
    || Object.keys(defaults.costs[0]).some((key) => costs[0][key] !== defaults.costs[0][key])
}

export function useCalculator() {
  const [state, dispatch] = useReducer(calculationReducer, undefined, initialCalculation)
  const nextId = useRef(1)
  return {
    state,
    setField: (field, value) => dispatch({ type: 'field', field, value }),
    setCost: (id, field, value) => dispatch({ type: 'cost', id, field, value }),
    addCost: () => {
      const id = nextId.current++
      dispatch({ type: 'add', id })
      return id
    },
    removeCost: (id) => dispatch({ type: 'remove', id }),
    reset: () => dispatch({ type: 'reset' }),
  }
}
