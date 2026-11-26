import { useState, useCallback, useEffect, useMemo } from 'react';
import { api } from '../services/api';

export default function useJobs() {
  const [all, setAll] = useState([]);
  const [posts, setPosts] = useState([]);
  const [dir, setDir] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [j, p, a] = await Promise.all([api('/jobs'), api('/alumni-posts?limit=200'), api('/alumni')]);
      setAll(j.items);
      setPosts(p.items);
      setDir(a.items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const jobs = useMemo(() => all.filter((j) => j.status === 'approved'), [all]);
  const myJobs = useMemo(() => all.filter((j) => j.mine && j.status !== 'approved'), [all]);
  const people = useMemo(() => dir.filter((a) => a.status === 'approved'), [dir]);
  const myPeople = useMemo(() => dir.filter((a) => a.mine && a.status !== 'approved'), [dir]);

  const addJob = useCallback(async (data) => {
    const d = await api('/jobs', { method: 'POST', body: data });
    setAll((v) => [d.item, ...v]);
    return d.item;
  }, []);
  const removeJob = useCallback(async (id) => {
    await api(`/jobs/${id}`, { method: 'DELETE' });
    setAll((v) => v.filter((x) => x.id !== id));
  }, []);

  const addPerson = useCallback(async (data) => {
    const d = await api('/alumni', { method: 'POST', body: data });
    setDir((v) => [d.item, ...v]);
    return d.item;
  }, []);
  const removePerson = useCallback(async (id) => {
    await api(`/alumni/${id}`, { method: 'DELETE' });
    setDir((v) => v.filter((x) => x.id !== id));
  }, []);

  const addPost = useCallback(async (data) => {
    const d = await api('/alumni-posts', { method: 'POST', body: data });
    setPosts((v) => [d.item, ...v]);
    return d.item;
  }, []);
  const removePost = useCallback(async (id) => {
    await api(`/alumni-posts/${id}`, { method: 'DELETE' });
    setPosts((v) => v.filter((x) => x.id !== id));
  }, []);

  return { jobs, myJobs, people, myPeople, posts, addJob, removeJob, addPerson, removePerson, addPost, removePost, loading, error, reload: load };
}