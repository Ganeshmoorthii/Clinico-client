import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, Check, ChevronRight, Eye, Plus, Save, Trash2 } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import { createQuestion, deleteQuestion, getFormById, getLookupAttributes, getLookupValues, getQuestions, updateQuestion } from '../services/formService';

const questionTypes = ['TEXT', 'TEXTAREA', 'NUMBER', 'DATE', 'BOOLEAN', 'DROPDOWN', 'RADIO', 'MULTISELECT'];
const lookupTypes = ['DROPDOWN', 'RADIO', 'MULTISELECT'];

function FormBuilderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [lookupAttributes, setLookupAttributes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [error, setError] = useState('');
  const [editorError, setEditorError] = useState('');
  const [questionData, setQuestionData] = useState(null);
  const [saving, setSaving] = useState(false);

  const refreshQuestions = useCallback(async () => {
    setQuestions(await getQuestions(id));
    setError('');
  }, [id]);

  useEffect(() => {
    let active = true;
    async function loadBuilder() {
      setLoading(true);
      try {
        const [loadedForm, loadedQuestions, loadedAttributes] = await Promise.all([
          getFormById(id),
          getQuestions(id),
          getLookupAttributes(),
        ]);
        if (!active) return;
        setForm(loadedForm);
        setQuestions(loadedQuestions);
        setLookupAttributes(loadedAttributes);
        setError('');
      } catch (loadError) {
        if (active) setError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadBuilder();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return <div className="page-stack"><div className="panel empty-state"><span>Loading form builder…</span></div></div>;
  }

  if (!form) {
    if (error) return <div className="page-stack"><div className="alert alert-error" role="alert">{error}</div><button className="button button-secondary" type="button" onClick={() => navigate('/forms')}><ArrowLeft size={16} /> Back to forms</button></div>;
    return <div className="page-stack"><div className="alert alert-error">This form could not be found.</div><button className="button button-secondary" type="button" onClick={() => navigate('/forms')}><ArrowLeft size={16} /> Back to forms</button></div>;
  }

  function openEditor(question = null) {
    const newOrder = Math.max(0, ...questions.map((item) => item.displayOrder)) + 1;
    setEditingQuestion(question);
    setQuestionData(question ? {
      questionText: question.questionText,
      questionType: question.questionType,
      lookupAttributeId: question.lookupAttributeId ?? '',
      isRequired: question.isRequired,
      displayOrder: question.displayOrder,
      isActive: question.isActive,
      lookupOptions: (question.lookupOptions ?? []).map((option) => ({ ...option })),
    } : {
      questionText: '',
      questionType: 'TEXT',
      lookupAttributeId: '',
      isRequired: false,
      displayOrder: newOrder,
      isActive: true,
      lookupOptions: [],
    });
    setEditorError('');
    setEditorOpen(true);
  }

  function changeType(questionType) {
    setQuestionData((current) => ({
      ...current,
      questionType,
      lookupAttributeId: lookupTypes.includes(questionType) ? current.lookupAttributeId : '',
      lookupOptions: lookupTypes.includes(questionType) ? current.lookupOptions : [],
    }));
  }

  async function changeLookupAttribute(attributeId) {
    setQuestionData((current) => ({ ...current, lookupAttributeId: attributeId, lookupOptions: [] }));
    if (!attributeId) return;
    try {
      const lookupOptions = await getLookupValues(attributeId);
      setQuestionData((current) => current.lookupAttributeId === attributeId ? { ...current, lookupOptions } : current);
    } catch (lookupError) {
      setEditorError(lookupError.message);
    }
  }

  async function saveQuestion(event) {
    event.preventDefault();
    if (!questionData.questionText.trim()) {
      setEditorError('Question text is required.');
      return;
    }
    if (lookupTypes.includes(questionData.questionType) && (!questionData.lookupAttributeId || questionData.lookupOptions.length === 0)) {
      setEditorError('Select a lookup attribute that contains at least one active value.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...questionData,
        questionText: questionData.questionText.trim(),
        displayOrder: Math.max(1, Number(questionData.displayOrder) || 1),
        formId: id,
      };
      if (editingQuestion) await updateQuestion(editingQuestion.id, payload);
      else await createQuestion(payload);
      await refreshQuestions();
      setEditorOpen(false);
    } catch (saveError) {
      setEditorError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function moveQuestion(index, direction) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= questions.length) return;
    const reordered = [...questions];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    try {
      for (let itemIndex = 0; itemIndex < reordered.length; itemIndex += 1) {
        await updateQuestion(reordered[itemIndex].id, {
          ...reordered[itemIndex],
          displayOrder: itemIndex + 1,
        });
      }
      await refreshQuestions();
    } catch (actionError) {
      setError(actionError.message);
    }
  }

  async function handleDelete() {
    try {
      await deleteQuestion(deleteTarget.id);
      setDeleteTarget(null);
      await refreshQuestions();
    } catch (actionError) {
      setError(actionError.message);
      setDeleteTarget(null);
    }
  }

  return (
    <div className="page-stack">
      <div className="builder-toolbar">
        <button className="back-link" type="button" onClick={() => navigate('/forms')}><ArrowLeft size={16} /> All forms</button>
        <div className="builder-actions"><button className="button button-secondary" type="button" onClick={() => navigate(`/forms/${id}/fill`)}><Eye size={16} /> Preview</button></div>
      </div>
      <div className="builder-title">
        <div><div className="breadcrumb">Forms <ChevronRight size={13} /> {form.formName}</div><h1>{form.formName}</h1><p>{form.description || 'Add questions to build your form.'}</p></div>
        <StatusBadge status={form.isActive ? 'Active' : 'Inactive'} />
      </div>
      {!form.isActive && <div className="alert alert-warning">This form is inactive. It can be edited and previewed, but respondents cannot submit it.</div>}
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <section className="panel question-panel">
        <div className="panel-heading">
          <div><h2>Questions <span className="count-chip">{questions.length}</span></h2><p>Arrange and configure the fields in your form.</p></div>
          <button className="button button-primary" type="button" onClick={() => openEditor()}><Plus size={16} /> Add question</button>
        </div>
        {questions.length === 0 ? <div className="empty-state"><div className="empty-state-icon"><Plus size={21} /></div><strong>No questions yet</strong><span>Start by adding the first question to this form.</span><button className="button button-primary" type="button" onClick={() => openEditor()}><Plus size={16} /> Add your first question</button></div> : (
          <div className="question-list">
            {questions.map((question, index) => (
              <article className={`question-card${question.isActive ? '' : ' question-inactive'}`} key={question.id}>
                <div className="question-order">
                  <button className="icon-button" type="button" aria-label={`Move question ${index + 1} up`} disabled={index === 0} onClick={() => moveQuestion(index, -1)}><ArrowUp size={15} /></button>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <button className="icon-button" type="button" aria-label={`Move question ${index + 1} down`} disabled={index === questions.length - 1} onClick={() => moveQuestion(index, 1)}><ArrowDown size={15} /></button>
                </div>
                <div className="question-summary"><div className="question-summary-heading"><strong>{question.questionText}</strong>{question.isRequired && <span className="mini-required">Required</span>}</div><div className="question-meta"><span className="type-pill">{question.questionType}</span>{lookupTypes.includes(question.questionType) && <span>{question.lookupOptions.length} options</span>}</div></div>
                <div className="question-state">{question.isActive ? <span className="active-dot"><Check size={12} /> Active</span> : <span className="inactive-label">Inactive</span>}</div>
                <div className="question-actions"><button className="button button-tertiary" type="button" onClick={() => openEditor(question)}>Edit</button><button className="icon-button danger-icon" type="button" aria-label={`Delete ${question.questionText}`} onClick={() => setDeleteTarget(question)}><Trash2 size={16} /></button></div>
              </article>
            ))}
          </div>
        )}
      </section>

      {editorOpen && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditorOpen(false); }}>
        <section className="dialog-card question-dialog" role="dialog" aria-modal="true" aria-labelledby="question-dialog-title">
          <div className="dialog-top"><div><h2 id="question-dialog-title">{editingQuestion ? 'Edit question' : 'Add a question'}</h2><p>Configure how this field appears to respondents.</p></div><button className="icon-button" type="button" aria-label="Close dialog" onClick={() => setEditorOpen(false)}>×</button></div>
          <form onSubmit={saveQuestion}>
            {editorError && <div className="alert alert-error" role="alert">{editorError}</div>}
            <div className="field"><label className="field-label" htmlFor="question-text">Question text <span className="required-mark">*</span></label><input id="question-text" autoFocus maxLength="250" value={questionData.questionText} onChange={(event) => setQuestionData({ ...questionData, questionText: event.target.value })} placeholder="e.g. What is your full name?" required /></div>
            <div className="form-grid">
              <div className="field"><label className="field-label" htmlFor="question-type">Question type</label><select id="question-type" value={questionData.questionType} onChange={(event) => changeType(event.target.value)}>{questionTypes.map((type) => <option key={type} value={type}>{type}</option>)}</select></div>
              <div className="field"><label className="field-label" htmlFor="question-order">Display order</label><input id="question-order" type="number" min="1" value={questionData.displayOrder} onChange={(event) => setQuestionData({ ...questionData, displayOrder: event.target.value })} /></div>
            </div>
            {lookupTypes.includes(questionData.questionType) && <div className="lookup-editor">
              <div className="lookup-heading"><div><strong>Lookup options</strong><small>Options come from the lookup values configured in the backend.</small></div></div>
              <div className="field">
                <label className="field-label" htmlFor="lookup-attribute">Lookup attribute</label>
                <select id="lookup-attribute" value={questionData.lookupAttributeId} onChange={(event) => { void changeLookupAttribute(event.target.value); }}>
                  <option value="">Select a lookup attribute</option>
                  {lookupAttributes.map((attribute) => <option key={attribute.id} value={attribute.id}>{attribute.attributeName} ({attribute.attributeCode})</option>)}
                </select>
              </div>
              {lookupAttributes.length === 0 && <p className="field-hint">No active lookup attributes are available. Add lookup data in the backend before creating choice questions.</p>}
              {questionData.lookupAttributeId && questionData.lookupOptions.map((option, index) => <div className="option-row" key={option.id}><span className="option-index">{index + 1}</span><span>{option.valueName}</span><code>{option.valueCode}</code></div>)}
            </div>}
            <div className="question-flags">
              <label className="switch-row"><span><strong>Required</strong><small>Users must answer this question</small></span><input type="checkbox" checked={questionData.isRequired} onChange={(event) => setQuestionData({ ...questionData, isRequired: event.target.checked })} /></label>
              <label className="switch-row"><span><strong>Active</strong><small>Show this question in the live form</small></span><input type="checkbox" checked={questionData.isActive} onChange={(event) => setQuestionData({ ...questionData, isActive: event.target.checked })} /></label>
            </div>
            <div className="dialog-actions"><button className="button button-secondary" type="button" disabled={saving} onClick={() => setEditorOpen(false)}>Cancel</button><button className="button button-primary" type="submit" disabled={saving}><Save size={15} /> {saving ? 'Saving…' : editingQuestion ? 'Save question' : 'Add question'}</button></div>
          </form>
        </section>
      </div>}
      {deleteTarget && <ConfirmDialog title="Delete this question?" onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete}>
        <p><strong>{deleteTarget.questionText}</strong> will be removed from this form.</p>
      </ConfirmDialog>}
    </div>
  );
}

export default FormBuilderPage;