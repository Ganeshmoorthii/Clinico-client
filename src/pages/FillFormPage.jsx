import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ClipboardCheck, Send, Save } from 'lucide-react';
import QuestionRenderer from '../components/QuestionRenderer';
import StatusBadge from '../components/StatusBadge';
import { getFormById, getQuestions, saveDraft, submitResponse } from '../services/formService';

function isAnswered(value) {
  return Array.isArray(value) ? value.length > 0 : value !== '' && value !== null && value !== undefined;
}

function validateAnswers(questions, answers) {
  const errors = {};
  questions.forEach((question) => {
    const value = answers[question.id];
    if (question.isRequired && !isAnswered(value)) {
      errors[question.id] = 'This question is required.';
      return;
    }
    if (!isAnswered(value)) return;
    if (question.questionType === 'NUMBER' && !Number.isFinite(Number(value))) {
      errors[question.id] = 'Enter a valid number.';
    }
    if (question.questionType === 'DATE') {
      const validShape = /^\d{4}-\d{2}-\d{2}$/.test(value);
      const parsed = validShape ? new Date(`${value}T00:00:00`) : null;
      if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
        errors[question.id] = 'Enter a valid date.';
      }
    }
  });
  return errors;
}

function FillFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [responseId, setResponseId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadForm() {
      setLoading(true);
      try {
        const [loadedForm, loadedQuestions] = await Promise.all([getFormById(id), getQuestions(id)]);
        if (!active) return;
        setForm(loadedForm);
        setQuestions(loadedQuestions.filter((question) => question.isActive));
        setLoadError('');
      } catch (error) {
        if (active) setLoadError(error.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadForm();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return <div className="page-stack"><div className="panel empty-state"><span>Loading form…</span></div></div>;
  }

  if (!form) {
    if (loadError) return <div className="page-stack"><div className="alert alert-error" role="alert">{loadError}</div><Link className="back-link" to="/forms"><ArrowLeft size={16} /> Back to forms</Link></div>;
    return <div className="page-stack"><div className="alert alert-error">This form could not be found.</div><Link className="back-link" to="/forms"><ArrowLeft size={16} /> Back to forms</Link></div>;
  }

  function collectAnswers() {
    return questions.map((question) => ({ questionId: question.id, questionType: question.questionType, value: answers[question.id] ?? '' }));
  }

  async function handleSave(asSubmitted) {
    setMessage(null);
    if (asSubmitted) {
      const validationErrors = validateAnswers(questions, answers);
      setErrors(validationErrors);
      if (Object.keys(validationErrors).length > 0) {
        setMessage({ type: 'error', text: `Please complete the ${Object.keys(validationErrors).length} highlighted field${Object.keys(validationErrors).length === 1 ? '' : 's'} before submitting.` });
        return;
      }
      if (!form.isActive) {
        setMessage({ type: 'error', text: 'This form is inactive and cannot accept submissions.' });
        return;
      }
    }
    setBusy(true);
    try {
      const payload = { formId: id, answers: collectAnswers(), responseId };
      const saved = asSubmitted ? await submitResponse(payload) : await saveDraft(payload);
      setResponseId(saved.id);
      setIsSubmitted(asSubmitted);
      setErrors({});
      setMessage({ type: 'success', text: asSubmitted ? 'Your response has been submitted successfully.' : 'Your draft has been saved.' });
    } catch (saveError) {
      if (saveError.responseId) setResponseId(saveError.responseId);
      setMessage({ type: 'error', text: saveError.message });
    } finally {
      setBusy(false);
    }
  }

  const completion = questions.length ? Math.round((questions.filter((question) => isAnswered(answers[question.id])).length / questions.length) * 100) : 0;

  return (
    <div className="page-stack fill-page">
      <div className="builder-toolbar"><button className="back-link" type="button" onClick={() => navigate('/forms')}><ArrowLeft size={16} /> All forms</button><StatusBadge status={form.isActive ? 'Active' : 'Inactive'} /></div>
      <div className="fill-layout">
        <main className="fill-main">
          <section className="form-intro-card"><div className="form-intro-icon"><ClipboardCheck size={22} /></div><div className="breadcrumb">FORM PREVIEW <span>/</span> {form.formCode}</div><h1>{form.formName}</h1><p>{form.description || 'Please complete the form below.'}</p><div className="intro-meta"><span><strong>{questions.length}</strong> questions</span><span className="meta-divider" /><span><strong>{questions.filter((question) => question.isRequired).length}</strong> required</span></div></section>
          {message && <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`} role={message.type === 'error' ? 'alert' : 'status'}>{message.type === 'success' && <CheckCircle2 size={17} />}{message.text}{message.type === 'success' && responseId && <button className="text-button" type="button" onClick={() => navigate(`/responses/${responseId}`)}>View response</button>}</div>}
          {!form.isActive && <div className="alert alert-warning">This form is inactive. You can preview it, but submitting is disabled.</div>}
          {questions.length === 0 ? <section className="panel empty-state"><ClipboardCheck size={26} /><strong>No active questions</strong><span>Add and activate questions in the form builder to preview this form.</span><button className="button button-secondary" type="button" onClick={() => navigate(`/forms/${id}/builder`)}>Open form builder</button></section> : <>
            <section className="panel response-progress"><div><strong>Form progress</strong><span>{questions.filter((question) => isAnswered(answers[question.id])).length} of {questions.length} answered</span></div><div className="progress-track"><span style={{ width: `${completion}%` }} /></div></section>
            <form className="panel fill-form" onSubmit={(event) => { event.preventDefault(); handleSave(true); }} noValidate>
              <div className="fill-form-heading"><div><h2>Tell us about yourself</h2><p>Fields marked with <span className="required-mark">*</span> are required.</p></div></div>
              {questions.map((question) => <QuestionRenderer key={question.id} question={question} value={answers[question.id]} error={errors[question.id]} disabled={busy || isSubmitted} onChange={(value) => { setAnswers((current) => ({ ...current, [question.id]: value })); setErrors((current) => ({ ...current, [question.id]: '' })); setMessage(null); }} />)}
              <div className="fill-form-footer"><span>{isSubmitted ? 'This response has been submitted.' : 'Your information is handled securely.'}</span><div><button className="button button-secondary" type="button" disabled={busy || isSubmitted} onClick={() => handleSave(false)}><Save size={16} /> Save draft</button><button className="button button-primary" type="submit" disabled={busy || isSubmitted || !form.isActive}><Send size={16} /> {busy ? 'Saving…' : 'Submit response'}</button></div></div>
            </form>
          </>}
        </main>
        <aside className="fill-aside"><section className="panel progress-card"><span className="eyebrow">YOUR PROGRESS</span><div className="progress-number">{completion}<small>%</small></div><div className="progress-track"><span style={{ width: `${completion}%` }} /></div><p>Take your time. You can save a draft and come back later.</p></section><section className="panel help-card"><strong>Need help?</strong><p>If you have questions about this form, contact your clinic administrator.</p><span>Form code</span><code>{form.formCode}</code></section></aside>
      </div>
    </div>
  );
}

export default FillFormPage;