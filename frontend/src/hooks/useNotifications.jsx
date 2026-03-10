import { useState, useEffect } from 'react';
import { notificationApi } from '../api/client.js';

export function useNotifications() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const items = await notificationApi.list();
      setList(items);
    } catch (err) {
      console.error('failed to load notifications', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async id => {
    try {
      await notificationApi.markRead(id);
      setList(prev => prev.map(n => (n.id === id ? { ...n, is_read: true } : n)));
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = list.filter(n => !n.is_read).length;

  return { list, loading, load, markRead, unreadCount };
}
