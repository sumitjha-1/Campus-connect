import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext/AuthContext';

export default function useSavedItems(type) {
  const { user } = useAuth();
  const uid = user?.id;
  const [ids, setIds] = useState([]);
  const ref = useRef([]);
  ref.current = ids;

  useEffect(() => {
    if (!uid) { setIds([]); return; }
    let off = false;
    api(`/saved/${type}`).then((d) => !off && setIds(d.keys)).catch(() => {});
    return () => { off = true; };
  }, [type, uid]);

  const toggle = useCallback(async (key) => {
    const on = ref.current.includes(key);
    setIds((v) => (on ? v.filter((x) => x !== key) : [...v, key]));
    try {
      await api(`/saved/${type}`, { method: on ? 'DELETE' : 'PUT', body: { key } });
    } catch {
      setIds((v) => (on ? [...v, key] : v.filter((x) => x !== key)));
    }
  }, [type]);

  return { ids, toggle, has: (id) => ids.includes(id) };
}