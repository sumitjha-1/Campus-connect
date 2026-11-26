import { useState, useCallback, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { withPos } from '../data/lostFoundData';

export default function useLostFound() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const d = await api('/lost-found?limit=200');
      setList(d.items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const items = useMemo(
    () => list.map(withPos).sort((a, b) => new Date(b.at) - new Date(a.at)),
    [list]
  );

  const add = useCallback(async (data) => {
    const fd = new FormData();
    ['type', 'title', 'cat', 'place', 'at', 'desc', 'reward', 'contact', 'vSpot', 'vMarks', 'vContents', 'vLabels'].forEach((k) => fd.append(k, data[k] ?? ''));
    fd.append('tags', JSON.stringify(data.tags || []));
    if (data.lat != null) { fd.append('lat', data.lat); fd.append('lng', data.lng); }
    if (data.photo?.startsWith('data:')) {
      const blob = await (await fetch(data.photo)).blob();
      fd.append('photo', blob, 'photo.jpg');
    }
    const d = await api('/lost-found', { method: 'POST', body: fd });
    setList((v) => [d.item, ...v]);
    return d.item;
  }, []);

  const markReturned = useCallback(async (id) => {
    const d = await api(`/lost-found/${id}/return`, { method: 'POST' });
    setList((v) => v.map((x) => (x.id === id ? d.item : x)));
  }, []);

  const remove = useCallback(async (id) => {
    await api(`/lost-found/${id}`, { method: 'DELETE' });
    setList((v) => v.filter((x) => x.id !== id));
  }, []);

  return { items, add, markReturned, remove, loading, error, reload: load };
}