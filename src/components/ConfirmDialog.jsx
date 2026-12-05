import { AlertTriangle, X } from 'lucide-react';

function ConfirmDialog({ title, children, confirmLabel = 'Delete', onConfirm, onCancel, busy = false }) {
  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) onCancel();
    }}>
      <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <button className="icon-button dialog-close" type="button" aria-label="Close dialog" onClick={onCancel}><X size={18} /></button>
        <div className="dialog-icon"><AlertTriangle size={22} /></div>
        <h2 id="dialog-title">{title}</h2>
        <div className="dialog-copy">{children}</div>
        <div className="dialog-actions">
          <button type="button" className="button button-secondary" onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className="button button-danger" onClick={onConfirm} disabled={busy}>{busy ? 'Working…' : confirmLabel}</button>
        </div>
      </section>
    </div>
  );
}

export default ConfirmDialog;
