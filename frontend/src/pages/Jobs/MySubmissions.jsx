import { Trash2 } from 'lucide-react';

export default function MySubmissions({ title, items, onDelete }) {
  if (!items.length) return null;
  return (
    <div className="jb-mine">
      <h4>{title}</h4>
      {items.map((x) => (
        <div className="jb-mrow" key={x.id}>
          <b>{x.name}</b>
          <span className={`jb-chip ${x.status}`}>{x.status === 'pending' ? 'Waiting for review' : 'Rejected'}</span>
          {x.reason && <small>Reason: {x.reason}</small>}
          <button type="button" className="jb-cp" onClick={() => onDelete(x.id)}><Trash2 size={13} />Delete</button>
        </div>
      ))}
    </div>
  );
}