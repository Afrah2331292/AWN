import { useEffect, useState } from 'react';
export const toTags = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
export const Tags = ({ list = [] }) => <span>{list.map((t) => <span className="tag" key={t}>{t}</span>)}</span>;
export const Loading = ({ text = 'Loading…' }) => <p className="muted" role="status">{text}</p>;
export const ErrorBox = ({ error }) => error ? <p className="alert" role="alert">{error.message || String(error)}</p> : null;

// Runs an async loader; exposes {data, loading, error, reload}
export function useAsync(fn, deps = []) {
  const [st, setSt] = useState({ loading: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true; setSt((s) => ({ ...s, loading: true }));
    fn().then((data) => live && setSt({ data, loading: false }), (error) => live && setSt({ error, loading: false }));
    return () => { live = false; };
  }, [...deps, n]);
  return { ...st, reload: () => setN((x) => x + 1) };
}

// Message a student wrote when asking for a mentor
export const RequestMessage = ({ message, label = 'Student message' }) => message ? (
  <div className="request-message">
    <strong>{label}</strong>
    <p>{message}</p>
  </div>
) : null;
