import { useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import Brand from './components/Brand.jsx'
import CalculatorForm from './features/calculator/CalculatorForm.jsx'
import Results from './features/calculator/Results.jsx'
import { hasCalculationChanges, useCalculator } from './features/calculator/useCalculator.js'
import { evaluateCalculation } from './features/economics/calculations.js'

export default function App() {
  const calculator = useCalculator()
  const result = evaluateCalculation(calculator.state)
  const [resetCount, setResetCount] = useState(0)
  const resetDialog = useRef(null)
  const updateRequested = useRef(false)
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onNeedReload() {
      if (updateRequested.current) window.location.reload()
    },
  })

  async function applyUpdate() {
    updateRequested.current = true
    const registration = await navigator.serviceWorker.getRegistration()
    if (registration?.waiting) {
      await updateServiceWorker()
    } else {
      window.location.reload()
    }
  }

  function reset() {
    calculator.reset()
    setResetCount((count) => count + 1)
    resetDialog.current.close()
    document.getElementById('product-name').focus()
  }

  function requestReset() {
    if (hasCalculationChanges(calculator.state)) {
      resetDialog.current.showModal()
    } else {
      reset()
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="app-width topbar-inner">
          <Brand />
          <span className="header-divider" aria-hidden="true" />
          <h1>Calculadora de costos y precios</h1>
          <span className="currency-tag" aria-label="Pesos argentinos">ARS</span>
        </div>
      </header>

      <main className="app-width workspace">
        {needRefresh && (
          <div className="update-banner" role="status">
            <p>Hay una nueva versión. Al actualizar se limpia el cálculo abierto.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="button secondary" onClick={() => setNeedRefresh(false)}>Más tarde</button>
              <button type="button" className="button primary" onClick={applyUpdate}>Actualizar</button>
            </div>
          </div>
        )}
        <div className="workspace-grid">
          <CalculatorForm calculator={calculator} result={result} />
          <Results state={calculator.state} setField={calculator.setField} result={result} onReset={requestReset} resetCount={resetCount} />
        </div>
      </main>

      <dialog ref={resetDialog} className="reset-dialog" aria-labelledby="reset-title" aria-describedby="reset-description">
        <h2 id="reset-title">¿Empezar un nuevo cálculo?</h2>
        <p id="reset-description">Se descartarán los datos del cálculo actual.</p>
        <form method="dialog" className="dialog-actions">
          <button className="button secondary" autoFocus>Cancelar</button>
          <button className="button primary" type="button" onClick={reset}>Nuevo cálculo</button>
        </form>
      </dialog>
    </>
  )
}
