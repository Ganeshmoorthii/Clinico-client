function FormField({ label, htmlFor, required = false, hint, error, children }) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      {label && <label className="field-label" htmlFor={htmlFor}>{label}{required && <span className="required-mark"> *</span>}</label>}
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}

export default FormField;