function QuestionRenderer({ question, value, onChange, error, disabled = false, name }) {
  const options = question.lookupOptions ?? [];
  const fieldId = `question-${question.id}`;

  function renderInput() {
    switch (question.questionType) {
      case 'TEXT':
        return <input id={fieldId} type="text" value={value ?? ''} disabled={disabled} onChange={(event) => onChange(event.target.value)} />;
      case 'TEXTAREA':
        return <textarea id={fieldId} rows="4" value={value ?? ''} disabled={disabled} onChange={(event) => onChange(event.target.value)} />;
      case 'NUMBER':
        return <input id={fieldId} type="number" step="any" value={value ?? ''} disabled={disabled} onChange={(event) => onChange(event.target.value)} />;
      case 'DATE':
        return <input id={fieldId} type="date" value={value ?? ''} disabled={disabled} onChange={(event) => onChange(event.target.value)} />;
      case 'BOOLEAN':
        return (
          <div className="boolean-options" role="radiogroup" aria-labelledby={`${fieldId}-label`}>
            {['Yes', 'No'].map((option) => (
              <label className="choice-option" key={option}>
                <input type="radio" name={name ?? fieldId} value={option === 'Yes' ? 'true' : 'false'} checked={value === (option === 'Yes' ? 'true' : 'false')} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
                <span>{option}</span>
              </label>
            ))}
          </div>
        );
      case 'DROPDOWN':
        return (
          <select id={fieldId} value={value ?? ''} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
            <option value="">Select an option</option>
            {options.map((option) => <option value={option.id} key={option.id}>{option.valueName}</option>)}
          </select>
        );
      case 'RADIO':
        return (
          <div className="choice-list" role="radiogroup" aria-labelledby={`${fieldId}-label`}>
            {options.map((option) => (
              <label className="choice-option" key={option.id}>
                <input type="radio" name={name ?? fieldId} value={option.id} checked={value === option.id} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
                <span>{option.valueName}</span>
              </label>
            ))}
          </div>
        );
      case 'MULTISELECT':
        return (
          <div className="choice-list" aria-labelledby={`${fieldId}-label`}>
            {options.map((option) => {
              const selected = Array.isArray(value) ? value : [];
              return (
                <label className="choice-option" key={option.id}>
                  <input type="checkbox" value={option.id} checked={selected.includes(option.id)} disabled={disabled} onChange={(event) => onChange(event.target.checked ? [...selected, option.id] : selected.filter((id) => id !== option.id))} />
                  <span>{option.valueName}</span>
                </label>
              );
            })}
            <p className="field-hint">Selections can be made here, but the current response API cannot save MULTISELECT answers.</p>
          </div>
        );
      default:
        return <p className="field-hint">Unsupported question type: {question.questionType}</p>;
    }
  }

  return (
    <div className={`field question-field${error ? ' has-error' : ''}`}>
      <label id={`${fieldId}-label`} className="field-label" htmlFor={['BOOLEAN', 'RADIO', 'MULTISELECT'].includes(question.questionType) ? undefined : fieldId}>
        {question.questionText}
        {question.isRequired && <span className="required-mark" aria-label="required"> *</span>}
      </label>
      {renderInput()}
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}

export default QuestionRenderer;
