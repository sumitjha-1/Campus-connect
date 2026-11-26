import { useState, useCallback, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import useSavedItems from './useSavedItems';

export default function useMarket() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const saved = useSavedItems('market');

  const load = useCallback(async () => {
    setError('');
    try {
      const d = await api('/market?limit=200');
      setList(d.items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const items = useMemo(() => [...list].sort((a, b) => new Date(b.at) - new Date(a.at)), [list]);

  const add = useCallback(async (data) => {
    const fd = new FormData();
    ['type', 'title', 'cat', 'price', 'negotiable', 'cond', 'place', 'desc', 'contact'].forEach((k) => fd.append(k, data[k] ?? ''));
    fd.append('tags', JSON.stringify(data.tags || []));
    if (data.photo?.startsWith('data:')) {
      const blob = await (await fetch(data.photo)).blob();
      fd.append('photo', blob, 'photo.jpg');
    }
    const d = await api('/market', { method: 'POST', body: fd });
    setList((v) => [d.item, ...v]);
    return d.item;
  }, []);

  const markSold = useCallback(async (id) => {
    const d = await api(`/market/${id}/sold`, { method: 'POST' });
    setList((v) => v.map((x) => (x.id === id ? d.item : x)));
  }, []);

  const remove = useCallback(async (id) => {
    await api(`/market/${id}`, { method: 'DELETE' });
    setList((v) => v.filter((x) => x.id !== id));
  }, []);

  return { items, add, markSold, remove, saved, loading, error, reload: load };
}