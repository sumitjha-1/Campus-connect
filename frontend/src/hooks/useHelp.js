import { useState, useCallback, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import useSavedItems from './useSavedItems';

export default function useHelp() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const saved = useSavedItems('help');

  const load = useCallback(async () => {
    setError('');
    try {
      const d = await api('/help?limit=200');
      setList(d.items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const items = useMemo(() => [...list].sort((a, b) => new Date(b.at) - new Date(a.at)), [list]);
  const joined = useMemo(() => list.filter((x) => x.joinedByMe).map((x) => x.id), [list]);

  const replace = (item) => setList((v) => v.map((x) => (x.id === item.id ? item : x)));

  const add = useCallback(async (data) => {
    const d = await api('/help', { method: 'POST', body: data });
    setList((v) => [d.item, ...v]);
    return d.item;
  }, []);

  const join = useCallback(async (id) => replace((await api(`/help/${id}/join`, { method: 'POST' })).item), []);
  const markDone = useCallback(async (id) => replace((await api(`/help/${id}/done`, { method: 'POST' })).item), []);
  const remove = useCallback(async (id) => {
    await api(`/help/${id}`, { method: 'DELETE' });
    setList((v) => v.filter((x) => x.id !== id));
  }, []);

  return { items, add, markDone, remove, saved, joined, join, loading, error, reload: load };
}