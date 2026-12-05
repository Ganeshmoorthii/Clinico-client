import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, ClipboardCheck, Eye, Filter, Search } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { getResponses } from '../services/formService';

const responseStatuses = ['All status', 'Draft', 'Submitted', 'Approved', 'Rejected'];

function ResponsesPage() {
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All status');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const visibleResponses = useMemo(() => responses.filter((response) => {
    const matchesText = `${response.id} ${response.formName} ${response.userId}`.toLowerCase().includes(search.trim().toLowerCase());
    return matchesText && (statusFilter === 'All status' || response.status === statusFilter);
  }), [responses, search, statusFilter]);
  const counts = responseStatuses.slice(1).map((status) => ({ status, count: responses.filter((response) => response.status === status).length }));

  const refresh = useCallback(async () => {
    try {
      setResponses(await getResponses());
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getResponses()
      .then((loadedResponses) => {
        if (active) {
          setResponses(loadedResponses);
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

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div><div className="breadcrumb">Workspace <span>/</span> Responses</div><h1>Responses</h1><p>Review and track form submissions from your users.</p></div>
        <button className="button button-secondary" type="button" onClick={() => { setLoading(true); void refresh(); }} disabled={loading}><ArrowUpRight size={16} /> Refresh list</button>
      </div>
      <section className="response-summary">
        <div className="response-total"><span className="stat-icon stat-violet"><ClipboardCheck size={19} /></span><div><small>Total responses</small><strong>{responses.length}</strong></div></div>
        {counts.map(({ status, count }) => <button className={`response-status-count${statusFilter === status ? ' selected' : ''}`} type="button" key={status} onClick={() => setStatusFilter(statusFilter === status ? 'All status' : status)}><StatusBadge status={status} /><strong>{count}</strong></button>)}
      </section>
      <section className="panel">
        <div className="panel-heading"><div><h2>All responses</h2><p>{visibleResponses.length} matching submissions</p></div><div className="table-controls"><label className="search-field"><Search size={17} /><input type="search" aria-label="Search responses" placeholder="Search ID, form, or user..." value={search} onChange={(event) => setSearch(event.target.value)} /></label><label className="filter-field"><Filter size={16} /><select aria-label="Filter responses by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>{responseStatuses.map((status) => <option key={status}>{status}</option>)}</select></label></div></div>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div className="table-wrap">
          <table>
            <thead><tr><th>RESPONSE ID</th><th>FORM NAME</th><th>USER ID</th><th>STATUS</th><th>CREATED DATE</th><th>SUBMITTED DATE</th><th className="align-right">ACTION</th></tr></thead>
            <tbody>{loading && <tr><td colSpan="7"><div className="empty-state"><span>Loading responses…</span></div></td></tr>}{!loading && visibleResponses.map((response) => <tr key={response.id}>
              <td><span className="response-id">{response.id}</span></td><td><strong className="plain-strong">{response.formName}</strong></td><td>{response.userId}</td><td><StatusBadge status={response.status} /></td>
              <td>{new Date(response.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
              <td>{response.submittedAt ? new Date(response.submittedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : <span className="muted-text">—</span>}</td>
              <td className="align-right"><button className="button button-tertiary" type="button" onClick={() => navigate(`/responses/${response.id}`)}><Eye size={15} /> View</button></td>
            </tr>)}
            {!loading && visibleResponses.length === 0 && <tr><td colSpan="7"><div className="empty-state"><Search size={24} /><strong>No responses found</strong><span>Try a different search term or status.</span></div></td></tr>}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default ResponsesPage;
