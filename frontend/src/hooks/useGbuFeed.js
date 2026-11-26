import { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';

// kind is 'event' or 'notice'. status is 'loading' | 'live' | 'snapshot'.
export default function useGbuFeed(kind, fallback) {
  const [s, setS] = useState({ items: [], status: 'loading' });
  const [n, setN] = useState(0);
  useEffect(() => {
    let off = false;
    setS((v) => ({ ...v, status: 'loading' }));
    api(`/events?kind=${kind}`)
      .then((d) => {
        if (off) return;
        if (!d.items.length) throw new Error('empty');
        setS({ items: d.items, status: 'live' });
      })
      .catch(() => !off && setS({ items: fallback, status: 'snapshot' }));
    return () => { off = true; };
  }, [kind, n]);
  const retry = useCallback(() => setN((v) => v + 1), []);
  return { ...s, retry };
}