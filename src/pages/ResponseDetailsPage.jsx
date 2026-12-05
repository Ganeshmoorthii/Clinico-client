import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, ClipboardCheck, UserRound } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { getResponseById } from '../services/formService';

function ResponseDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadResponse() {
      setLoading(true);
      try {
        const loadedResponse = await getResponseById(id);
        if (active) {
          setResponse(loadedResponse);
          setError('');
        }
      } catch (loadError) {
        if (active) setError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadResponse();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return <div className="page-stack"><div className="panel empty-state"><span>Loading response…</span></div></div>;
  }

  if (!response) {
    return <div className="page-stack"><div className="alert alert-error" role="alert">{error || 'This response could not be found.'}</div><Link className="back-link" to="/responses"><ArrowLeft size={16} /> All responses</Link></div>;
  }

  return (
    <div className="page-stack">
      <div className="builder-toolbar"><button className="back-link" type="button" onClick={() => navigate('/responses')}><ArrowLeft size={16} /> All responses</button><StatusBadge status={response.status} /></div>
      <div className="page-heading response-detail-heading"><div><div className="breadcrumb">Responses <span>/</span> {response.id}</div><h1>Response details</h1><p>{response.formName}</p></div><span className="response-id-large">{response.id}</span></div>
      <section className="detail-meta-grid">
        <article className="panel detail-meta-card"><span className="detail-icon"><ClipboardCheck size={17} /></span><div><small>FORM</small><strong>{response.formName}</strong></div></article>
        <article className="panel detail-meta-card"><span className="detail-icon"><UserRound size={17} /></span><div><small>USER ID</small><strong>{response.userId}</strong></div></article>
        <article className="panel detail-meta-card"><span className="detail-icon"><CalendarDays size={17} /></span><div><small>CREATED</small><strong>{new Date(response.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</strong></div></article>
        <article className="panel detail-meta-card"><span className="detail-icon"><CalendarDays size={17} /></span><div><small>SUBMITTED</small><strong>{response.submittedAt ? new Date(response.submittedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'Not submitted'}</strong></div></article>
      </section>
      <section className="panel answers-panel">
        <div className="panel-heading"><div><h2>Submitted answers</h2><p>{response.answers.length} answers recorded</p></div></div>
        {response.answers.length ? (
          <div className="answer-list">
            {response.answers.map((answer, index) => (
              <article className="answer-item" key={`${answer.questionId}-${index}`}>
                <div className="answer-number">{String(index + 1).padStart(2, '0')}</div>
                <div><strong>{answer.questionText}</strong><p>{answer.displayValue || '—'}</p><small>{answer.questionType}</small></div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state"><ClipboardCheck size={24} /><strong>No answers saved</strong><span>This response does not have any recorded answers.</span></div>
        )}
      </section>
    </div>
  );
}

export default ResponseDetailsPage;
