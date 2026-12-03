export default function Field({ label, id, suffix, prefix, error, hint, hiddenLabel, ...props }) {
  const description = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label className={hiddenLabel ? 'sr-only' : 'field-label'} htmlFor={id}>{label}</label>
      <div className="input-shell">
        {prefix && <span className="input-prefix" aria-hidden="true">{prefix}</span>}
        <input
          id={id}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={description || undefined}
          className={prefix ? 'has-prefix' : suffix ? 'has-suffix' : undefined}
          {...props}
        />
        {suffix && <span className="input-suffix" aria-hidden="true">{suffix}</span>}
      </div>
      {hint && <p id={`${id}-hint`} className="hint">{hint}</p>}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  )
}
