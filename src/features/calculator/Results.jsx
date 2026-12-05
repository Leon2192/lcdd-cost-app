import { AlertCircle, ChartNoAxesColumn, Check, Clipboard, Equal, RotateCcw, Wallet } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Field from '../../components/Field.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { createQuote } from '../../utils/clipboard.js'
import { formatPercent, moneyValue } from '../../utils/currency.js'
import { COMMERCIAL_STATUS } from '../economics/commercialCalculations.js'

const percentageValue = (value, available) => available ? value === null ? 'No disponible' : formatPercent(value) : '—'
const commercialNotices = {
  [COMMERCIAL_STATUS.TARGET_REACHED]: {
    tone: 'success',
    icon: Check,
    title: 'Margen objetivo alcanzado.',
    description: 'La operación alcanza o supera el margen objetivo de la modalidad comercial seleccionada.',
  },
  [COMMERCIAL_STATUS.NEGOTIATION]: {
    tone: 'caution',
    icon: AlertCircle,
    title: 'Negociación comercial.',
    description: 'El margen se encuentra dentro del rango de negociación. Requiere justificación comercial.',
  },
  [COMMERCIAL_STATUS.FINANCIAL_EXCEPTION]: {
    tone: 'loss',
    icon: AlertCircle,
    title: 'Excepción financiera.',
    description: 'El margen se encuentra por debajo del mínimo establecido. Requiere autorización de Dirección General.',
  },
}

function Detail({ label, value, className }) {
  return <div className={className}><dt>{label}</dt><dd>{value}</dd></div>
}

function Notice({ children, tone = 'neutral', icon: Icon = AlertCircle }) {
  return <div className={`notice ${tone}`}><Icon size={17} aria-hidden="true" /><p>{children}</p></div>
}

function CommercialNotice({ status }) {
  const notice = commercialNotices[status]
  if (!notice) return <Notice>Todavía no es posible evaluar el margen comercial.</Notice>
  return (
    <Notice tone={notice.tone} icon={notice.icon}>
      <strong>{notice.title}</strong> {notice.description}
    </Notice>
  )
}

function QuoteActions({ quote, onReset }) {
  const [feedback, setFeedback] = useState({ kind: '', quote: '' })
  const timer = useRef(null)
  const manualCopy = useRef(null)
  const status = feedback.quote === quote ? feedback.kind : ''
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (status === 'error') {
      manualCopy.current?.focus()
      manualCopy.current?.select()
    }
  }, [status])

  async function copy() {
    window.clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(quote)
      setFeedback({ kind: 'copied', quote })
      timer.current = window.setTimeout(() => setFeedback({ kind: '', quote: '' }), 2600)
    } catch {
      setFeedback({ kind: 'error', quote })
    }
  }

  return (
    <section className="actions" aria-label="Acciones del cálculo">
      <button type="button" className="button primary" disabled={!quote} onClick={copy}>
        {status === 'copied' ? <Check size={18} aria-hidden="true" /> : <Clipboard size={18} aria-hidden="true" />}
        {status === 'copied' ? 'Presupuesto copiado' : 'Copiar presupuesto'}
      </button>
      <button type="button" className="button secondary" onClick={onReset}>
        <RotateCcw size={17} aria-hidden="true" /> Nuevo cálculo
      </button>
      <p className="sr-only" role="status">{status === 'copied' ? 'Presupuesto copiado al portapapeles.' : ''}</p>
      {status === 'error' && (
        <div className="manual-copy">
          <label htmlFor="manual-copy">El portapapeles no está disponible. Copiá el texto seleccionado.</label>
          <textarea id="manual-copy" ref={manualCopy} readOnly rows={6} value={quote} />
        </div>
      )}
    </section>
  )
}

export default function Results({ state, setField, result, onReset, resetCount }) {
  const { costs, sale, profit, payments, status, costShare, fields, costsComplete, belowTarget, zeroCost, commercial } = result
  const discounted = fields.discount.value?.gt(0)
  const effectiveMargin = commercial.marginUpperBound
    ? `Menor que ${formatPercent(commercial.marginUpperBound)}`
    : percentageValue(profit?.margin, Boolean(profit))
  return (
    <aside className="results grid gap-4" aria-labelledby="results-title">
      <section className="card results-card">
        <SectionTitle icon={ChartNoAxesColumn} id="results-title">Resultados económicos</SectionTitle>
        <dl className="sale-highlight">
          <Detail label="Precio de venta total neto" value={moneyValue(sale?.net)} className="sale-total" />
          <Detail label="Precio de venta unitario neto" value={moneyValue(sale?.netUnit)} className="sale-unit" />
        </dl>
        <dl className={`profit-grid ${status ?? ''}`}>
          <Detail label="Ganancia estimada total" value={moneyValue(profit?.total)} />
          <Detail label="Ganancia estimada por unidad" value={moneyValue(profit?.unit)} />
        </dl>
        <dl className="result-details">
          <Detail label={costs && !costsComplete ? 'Costo total parcial' : 'Costo total'} value={moneyValue(costs?.total)} />
          <Detail label={costs && !costsComplete ? 'Costo unitario parcial' : 'Costo unitario'} value={moneyValue(costs?.unit)} />
          <Detail label={discounted ? 'Margen efectivo con descuento' : 'Margen efectivo'} value={effectiveMargin} />
          <Detail label="Markup sobre costo" value={percentageValue(profit?.markup, Boolean(profit))} />
          <Detail label="Precio unitario antes del descuento" value={moneyValue(sale?.grossUnit)} />
          <Detail label="Total antes del descuento" value={moneyValue(sale?.gross)} />
          <Detail label="Descuento aplicado" value={moneyValue(sale?.discount)} />
        </dl>
        {costShare !== null && (
          <div className="share" aria-label="Distribución de la venta neta entre costos y ganancia">
            <div className="share-track" aria-hidden="true"><span style={{ width: `${costShare}%` }} /></div>
            <div className="share-labels">
              <span><i /> Costos</span>
              <span><i /> Ganancia estimada</span>
            </div>
          </div>
        )}
        <div className="notices" aria-live="polite">
          <CommercialNotice status={commercial.status} />
          {costs && !costsComplete && <Notice>Costos incompletos. Los costos mostrados son parciales.</Notice>}
          {sale && !costsComplete && !costs && <Notice>Completá los costos para calcular la ganancia estimada.</Notice>}
          {zeroCost && <Notice tone="caution">El costo total es cero. Ingresá un costo mayor que cero para calcular un precio sugerido.</Notice>}
          {belowTarget && <Notice tone="caution">El descuento reduce el margen por debajo del objetivo personalizado.</Notice>}
          {status === 'loss' && <Notice tone="loss">Este precio genera una pérdida estimada.</Notice>}
          {status === 'balanced' && <Notice icon={Equal}>Punto de equilibrio sobre los costos ingresados.</Notice>}
          {costsComplete && state.mode === 'suggested' && !fields.margin.value && !fields.margin.error && !zeroCost && (
            <Notice>Ingresá un margen personalizado para obtener el precio sugerido.</Notice>
          )}
          {costsComplete && state.mode === 'manual' && !fields.manualPrice.value && !fields.manualPrice.error && (
            <Notice>Ingresá el precio por unidad para completar la venta.</Notice>
          )}
        </div>
      </section>

      <section className="card payment-card" aria-labelledby="payment-title">
        <SectionTitle icon={Wallet} id="payment-title">Anticipo y saldo</SectionTitle>
        <div className="payment-grid">
          <Field id="advance" label="Anticipo (%)" inputMode="decimal" suffix="%" required
            value={state.advance} onChange={(event) => setField('advance', event.target.value)} error={fields.advance.error} />
          <dl>
            <Detail label="Anticipo" value={moneyValue(payments?.advance)} />
            <Detail label="Saldo" value={moneyValue(payments?.balance)} />
          </dl>
        </div>
      </section>

      <QuoteActions key={resetCount} quote={createQuote(state.name, result)} onReset={onReset} />
    </aside>
  )
}
