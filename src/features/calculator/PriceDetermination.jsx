import { ChevronDown, Info, Tags } from 'lucide-react'
import Field from '../../components/Field.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { COMMERCIAL_MARGIN_POLICY } from '../economics/commercialMarginPolicy.js'
import { formatPercent, moneyValue } from '../../utils/currency.js'

const priceMethods = [
  { id: 'policy', label: 'Según política' },
  { id: 'suggested', label: 'Margen personalizado' },
  { id: 'manual', label: 'Precio manual' },
]

function CommercialReferences({ references }) {
  return (
    <div className="commercial-references">
      <table>
        <caption>Referencias internas antes del descuento</caption>
        <thead>
          <tr><td /><th scope="col">Por unidad</th><th scope="col">Total</th></tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Precio objetivo oficial</th>
            <td>{moneyValue(references?.target.unit)}</td>
            <td>{moneyValue(references?.target.total)}</td>
          </tr>
          <tr>
            <th scope="row">Precio mínimo de negociación</th>
            <td>{moneyValue(references?.minimum.unit)}</td>
            <td>{moneyValue(references?.minimum.total)}</td>
          </tr>
        </tbody>
      </table>
      <dl>
        <div>
          <dt>Descuento máximo de referencia</dt>
          <dd>{references ? formatPercent(references.maximumDiscount) : 'No disponible'}</dd>
        </div>
      </dl>
    </div>
  )
}

export default function PriceDetermination({ state, result, setField }) {
  const { fields, commercial, suggestedUnit } = result
  const modality = fields.commercialModality.value
  const personalized = state.mode === 'suggested'
  const change = (field) => (event) => setField(field, event.target.value)

  return (
    <section className="card" aria-labelledby="price-title">
      <SectionTitle icon={Tags} id="price-title">Determinación del precio</SectionTitle>
      <label className="field-label" htmlFor="commercial-modality">Modalidad comercial</label>
      <div className="select-shell">
        <select
          id="commercial-modality"
          value={modality?.id ?? ''}
          onChange={change('commercialModalityId')}
          aria-invalid={fields.commercialModality.error ? 'true' : undefined}
          aria-describedby={fields.commercialModality.error ? 'commercial-modality-error' : undefined}
        >
          <option value="" hidden>Seleccioná una modalidad</option>
          {COMMERCIAL_MARGIN_POLICY.modalities.map(({ id, label }) => (
            <option key={id} value={id}>{label}</option>
          ))}
        </select>
        <ChevronDown size={15} aria-hidden="true" />
      </div>
      {fields.commercialModality.error && <p id="commercial-modality-error" className="field-error">{fields.commercialModality.error}</p>}
      <dl className="official-margins">
        <div><dt>Margen objetivo oficial</dt><dd>{modality ? formatPercent(modality.targetMargin) : '—'}</dd></div>
        <div><dt>Margen mínimo oficial</dt><dd>{modality ? formatPercent(modality.minimumMargin) : '—'}</dd></div>
      </dl>

      <fieldset className="segments price-methods">
        <legend className="field-label">Método de determinación del precio</legend>
        {priceMethods.map(({ id, label }) => (
          <label key={id}>
            <input type="radio" name="mode" value={id} checked={state.mode === id} onChange={change('mode')} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <div className="price-fields">
        {personalized && (
          <Field id="margin" label="Margen personalizado" inputMode="decimal" suffix="%"
            value={state.margin} onChange={change('margin')} error={fields.margin.error} />
        )}
        {state.mode === 'manual' && (
          <Field id="manual-price" label="Precio por unidad" inputMode="decimal" prefix="$"
            value={state.manualPrice} onChange={change('manualPrice')} error={fields.manualPrice.error} />
        )}
        <Field id="discount" label="Descuento" inputMode="decimal" suffix="%"
          value={state.discount} onChange={change('discount')} error={fields.discount.error} />
        {personalized && (
          <dl className="personalized-price">
            <div><dt>Precio sugerido personalizado por unidad</dt><dd>{moneyValue(suggestedUnit)}</dd></div>
          </dl>
        )}
      </div>
      <CommercialReferences references={commercial.references} />
      <div className="price-note">
        <Info size={16} aria-hidden="true" />
        <p>El margen mide la ganancia sobre la venta. El markup la mide sobre el costo.</p>
      </div>
    </section>
  )
}
