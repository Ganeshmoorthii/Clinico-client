import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDownUp, ClipboardList, Edit3, ExternalLink, FilePlus2, Filter, MoreHorizontal, Plus, Search, Trash2 } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { createForm, getForms, getQuestions, updateForm } from '../services/formService';

const blankForm = { formName: '', formCode: '', description: '', isActive: true };

async function loadFormsData() {
  const forms = await getForms();
  const counts = await Promise.all(forms.map(async (form) => [
    form.id,
    (await getQuestions(form.id)).length,
  ]));
  return { forms, questionCounts: Object.fromEntries(counts) };
}

function FormsPage() {
  const [forms, setForms] = useState([]);
  const [questionCounts, setQuestionCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All status');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingForm, setEditingForm] = useState(null);
  const [formData, setFormData] = useState(blankForm);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const refreshForms = useCallback(async () => {
    try {
      const data = await loadFormsData();
      setForms(data.forms);
      setQuestionCounts(data.questionCounts);
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadFormsData()
      .then((data) => {
        if (active) {
          setForms(data.forms);
          setQuestionCounts(data.questionCounts);
          setError('');
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const visibleForms = useMemo(() => forms.filter((form) => {
    const matchesSearch = `${form.formName} ${form.formCode}`.toLowerCase().includes(search.trim().toLowerCase());
    const matchesStatus = statusFilter === 'All status' || form.isActive === (statusFilter === 'Active');
    return matchesSearch && matchesStatus;
  }), [forms, search, statusFilter]);

  function openCreate() {
    setEditingForm(null);
    setFormData(blankForm);
    setFormError('');
    setDialogOpen(true);
  }

  function openEdit(form) {
    setEditingForm(form);
    setFormData({ formName: form.formName, formCode: form.formCode, description: form.description ?? '', isActive: form.isActive });
    setFormError('');
    setDialogOpen(true);
  }

  async function handleSave(event) {
    event.preventDefault();
    const duplicate = forms.some((form) => form.formCode.toLowerCase() === formData.formCode.trim().toLowerCase() && form.id !== editingForm?.id);
    if (duplicate) {
      setFormError('A form with this code already exists.');
      return;
    }
    if (!formData.formName.trim() || !formData.formCode.trim()) {
      setFormError('Form name and form code are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...formData, formName: formData.formName.trim(), formCode: formData.formCode.trim().toUpperCase(), description: formData.description.trim() };
      if (editingForm) await updateForm(editingForm.id, payload);
      else await createForm(payload);
      setDialogOpen(false);
      await refreshForms();
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(form) {
    try {
      await updateForm(form.id, { isActive: !form.isActive });
      await refreshForms();
    } catch (actionError) {
      setError(actionError.message);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="breadcrumb">Workspace <span>/</span> Forms</div>
          <h1>Forms</h1>
          <p>Build and manage the forms used across your clinics.</p>
        </div>
        <button className="button button-primary" type="button" onClick={openCreate}><Plus size={17} /> Create form</button>
      </div>

      <section className="stats-grid" aria-label="Form overview">
        <article className="stat-card"><span className="stat-icon stat-violet"><ClipboardList size={19} /></span><span className="stat-label">Total forms</span><strong>{forms.length}</strong><small>Across your workspace</small></article>
        <article className="stat-card"><span className="stat-icon stat-green"><FilePlus2 size={19} /></span><span className="stat-label">Active forms</span><strong>{forms.filter((form) => form.isActive).length}</strong><small>Available to respondents</small></article>
        <article className="stat-card"><span className="stat-icon stat-blue"><ArrowDownUp size={19} /></span><span className="stat-label">Total questions</span><strong>{Object.values(questionCounts).reduce((sum, count) => sum + count, 0)}</strong><small>Configured across all forms</small></article>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div><h2>All forms</h2><p>{forms.length} forms in your workspace</p></div>
          <div className="table-controls">
            <label className="search-field"><Search size={17} /><input type="search" aria-label="Search forms" placeholder="Search forms..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
            <label className="filter-field"><Filter size={16} /><select aria-label="Filter forms by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All status</option><option>Active</option><option>Inactive</option></select></label>
          </div>
        </div>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div className="table-wrap">
          <table>
            <thead><tr><th>FORM NAME</th><th>FORM CODE</th><th>DESCRIPTION</th><th>QUESTIONS</th><th>STATUS</th><th>CREATED</th><th className="align-right">ACTIONS</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan="7"><div className="empty-state"><span>Loading forms…</span></div></td></tr>}
              {!loading && visibleForms.map((form) => (
                <tr key={form.id}>
                  <td><div className="form-name-cell"><span className="table-icon"><FilePlus2 size={17} /></span><div><strong>{form.formName}</strong></div></div></td>
                  <td><span className="code-pill">{form.formCode}</span></td>
                  <td className="description-cell">{form.description || '—'}</td>
                  <td>{questionCounts[form.id] ?? 0} questions</td>
                  <td><StatusBadge status={form.isActive ? 'Active' : 'Inactive'} /></td>
                  <td>{new Date(form.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                  <td><div className="row-actions">
                    <button className="icon-button" type="button" title="Edit form" aria-label={`Edit ${form.formName}`} onClick={() => openEdit(form)}><Edit3 size={16} /></button>
                    <button className="icon-button" type="button" title="Open form builder" aria-label={`Build ${form.formName}`} onClick={() => navigate(`/forms/${form.id}/builder`)}><MoreHorizontal size={17} /></button>
                    <button className="icon-button" type="button" title="Preview form" aria-label={`Preview ${form.formName}`} onClick={() => navigate(`/forms/${form.id}/fill`)}><ExternalLink size={16} /></button>
                    <button className="icon-button" type="button" title={form.isActive ? 'Deactivate form' : 'Activate form'} aria-label={`${form.isActive ? 'Deactivate' : 'Activate'} ${form.formName}`} onClick={() => toggleStatus(form)}><span className={`status-toggle-dot${form.isActive ? ' is-on' : ''}`} /></button>
                    <button className="icon-button danger-icon" type="button" title="Form deletion is not available in the API" aria-label="Form deletion is not available in the API" disabled><Trash2 size={16} /></button>
                  </div></td>
                </tr>
              ))}
              {!loading && visibleForms.length === 0 && <tr><td colSpan="7"><div className="empty-state"><Search size={24} /><strong>No forms found</strong><span>Try changing your search or filters.</span></div></td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {dialogOpen && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialogOpen(false); }}>
        <section className="dialog-card form-dialog" role="dialog" aria-modal="true" aria-labelledby="form-dialog-title">
          <div className="dialog-top"><div><h2 id="form-dialog-title">{editingForm ? 'Edit form' : 'Create a form'}</h2><p>Add the details respondents will see.</p></div><button className="icon-button" type="button" aria-label="Close dialog" onClick={() => setDialogOpen(false)}>×</button></div>
          <form onSubmit={handleSave}>
            {formError && <div className="alert alert-error" role="alert">{formError}</div>}
            <div className="field"><label className="field-label" htmlFor="form-name">Form name <span className="required-mark">*</span></label><input id="form-name" autoFocus maxLength="100" value={formData.formName} onChange={(event) => setFormData({ ...formData, formName: event.target.value })} placeholder="e.g. Patient Intake" required /></div>
            <div className="field"><label className="field-label" htmlFor="form-code">Form code <span className="required-mark">*</span></label><input id="form-code" maxLength="40" value={formData.formCode} onChange={(event) => setFormData({ ...formData, formCode: event.target.value })} placeholder="e.g. PAT-INTAKE" required /></div>
            <div className="field"><label className="field-label" htmlFor="form-description">Description</label><textarea id="form-description" rows="3" maxLength="300" value={formData.description} onChange={(event) => setFormData({ ...formData, description: event.target.value })} placeholder="What is this form used for?" /></div>
            <label className="switch-row"><span><strong>Active</strong><small>Allow users to fill out this form</small></span><input type="checkbox" checked={formData.isActive} onChange={(event) => setFormData({ ...formData, isActive: event.target.checked })} /></label>
            <div className="dialog-actions"><button className="button button-secondary" type="button" disabled={saving} onClick={() => setDialogOpen(false)}>Cancel</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : editingForm ? 'Save changes' : 'Create form'}</button></div>
          </form>
        </section>
      </div>}
    </div>
  );
}

export default FormsPage;