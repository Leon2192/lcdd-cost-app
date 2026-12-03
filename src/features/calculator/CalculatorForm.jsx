import { BadgePercent, ChevronDown, Info, Layers3, Package, Plus, Tags, Trash2 } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import Field from '../../components/Field.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { moneyValue } from '../../utils/currency.js'

function CostRow({ cost, index, error, setCost, removeCost }) {
  const name = cost.name.trim() || `costo ${index + 1}`
  const id = `cost-${cost.id}`
  return (
    <div className="cost-row">
      <Field
        label={`Concepto del costo ${index + 1}`}
        id={`${id}-name`}
        hiddenLabel
        placeholder="Nombre del costo"
        value={cost.name}
        onChange={(event) => setCost(cost.id, 'name', event.target.value)}
      />
      <Field
        label={`Importe del costo ${index + 1}`}
        id={`${id}-amount`}
        hiddenLabel
        prefix="$"
        inputMode="decimal"
        value={cost.amount}
        error={error}
        onChange={(event) => setCost(cost.id, 'amount', event.target.value)}
      />
      <div className="select-shell">
        <label className="sr-only" htmlFor={`${id}-type`}>Tipo del costo {index + 1}</label>
        <select id={`${id}-type`} value={cost.type} onChange={(event) => setCost(cost.id, 'type', event.target.value)}>
          <option value="unit">Por unidad</option>
          <option value="order">Por pedido</option>
        </select>
        <ChevronDown size={15} aria-hidden="true" />
      </div>
      <button
        type="button"
        className="icon-button"
        aria-label={`Eliminar ${name}`}
        title={`Eliminar ${name}`}
        onClick={() => removeCost(cost.id)}
      >
        <Trash2 size={17} aria-hidden="true" />
      </button>
    </div>
  )
}

export default function CalculatorForm({ calculator, result }) {
  const { state, setField, setCost, addCost, removeCost } = calculator
  const { fields, costs, costsComplete } = result
  const focusAfterChange = useRef(null)
  const addButton = useRef(null)
  const suggested = state.mode === 'suggested'
  const change = (field) => (event) => setField(field, event.target.value)

  useLayoutEffect(() => {
    if (focusAfterChange.current == null) return
    const id = focusAfterChange.current
    const target = id === 'add' ? addButton.current : document.getElementById(`cost-${id}-name`)
    target?.focus()
    focusAfterChange.current = null
  }, [state.costs])

  function deleteCost(id) {
    const index = state.costs.findIndex((cost) => cost.id === id)
    focusAfterChange.current = state.costs[index + 1]?.id ?? state.costs[index - 1]?.id ?? 'add'
    removeCost(id)
  }

  return (
    <form className="editor grid gap-4" autoComplete="off" onSubmit={(event) => event.preventDefault()}>
      <section className="card" aria-labelledby="product-title">
        <SectionTitle icon={Package} id="product-title">Datos del producto</SectionTitle>
        <div className="product-fields">
          <Field id="product-name" label="Nombre del producto" placeholder="Ej. Vasos personalizados"
            value={state.name} onChange={change('name')} />
          <Field id="quantity" label="Cantidad de unidades" inputMode="numeric" required
            value={state.quantity} onChange={change('quantity')} error={fields.quantity.error} />
        </div>
      </section>

      <section className="card" aria-labelledby="costs-title">
        <SectionTitle icon={Layers3} id="costs-title">Componentes de costo</SectionTitle>
        <p className="section-note">Usá coma para decimales y punto para miles.</p>
        {state.costs.length > 0 && (
          <div className="cost-head" aria-hidden="true"><span>Concepto</span><span>Importe</span><span>Tipo de costo</span></div>
        )}
        <div className="cost-list">
          {state.costs.map((cost, index) => (
            <CostRow key={cost.id} cost={cost} index={index} error={fields.costs[index].error}
              setCost={setCost} removeCost={deleteCost} />
          ))}
        </div>
        <button
          className="add-button"
          type="button"
          ref={addButton}
          onClick={() => { focusAfterChange.current = addCost() }}
        >
          <Plus size={17} aria-hidden="true" /> Agregar costo
        </button>
        <dl className="cost-summary">
          <div>
            <dt>Costo total{costs && !costsComplete ? ' parcial' : ''}</dt>
            <dd>{moneyValue(costs?.total)}</dd>
          </div>
          <div>
            <dt>Costo unitario equivalente{costs && !costsComplete ? ' parcial' : ''}</dt>
            <dd>{moneyValue(costs?.unit)}</dd>
          </div>
        </dl>
        {!costsComplete && (
          <p className="hint costs-hint">
            {state.costs.length ? 'Completá los importes. Ingresá 0 si un costo es cero.' : 'Agregá al menos un componente de costo.'}
          </p>
        )}
      </section>

      <section className="card" aria-labelledby="price-title">
        <SectionTitle icon={Tags} id="price-title">Determinación del precio</SectionTitle>
        <fieldset className="segments">
          <legend className="sr-only">Modalidad de precio</legend>
          <label>
            <input type="radio" name="mode" value="suggested" checked={suggested} onChange={change('mode')} />
            <span><BadgePercent size={16} aria-hidden="true" /> Precio sugerido</span>
          </label>
          <label>
            <input type="radio" name="mode" value="manual" checked={!suggested} onChange={change('mode')} />
            <span><Tags size={16} aria-hidden="true" /> Precio manual</span>
          </label>
        </fieldset>
        <div className="price-fields">
          {suggested
            ? <Field key="margin" id="margin" label="Margen objetivo" inputMode="decimal" suffix="%"
                value={state.margin} onChange={change('margin')} error={fields.margin.error} />
            : <Field key="manual" id="manual-price" label="Precio por unidad" inputMode="decimal" prefix="$"
                value={state.manualPrice} onChange={change('manualPrice')} error={fields.manualPrice.error} />}
          <Field id="discount" label="Descuento" inputMode="decimal" suffix="%"
            value={state.discount} onChange={change('discount')} error={fields.discount.error} />
        </div>
        <div className="price-note">
          <Info size={16} aria-hidden="true" />
          <p>{suggested
            ? 'El margen mide la ganancia sobre la venta. El markup la mide sobre el costo. El precio sugerido se calcula antes del descuento.'
            : 'El descuento se aplica sobre el total antes del descuento.'}</p>
        </div>
      </section>
    </form>
  )
}
