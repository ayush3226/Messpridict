import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { markAllNotificationsRead, getUserDaysLeft } from '../lib/admin';
import {
  clearManagerSession,
  findUserById,
  getManagerSession,
} from '../lib/storage';
import { User } from '../lib/types';

export function useManagerAuth() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const load = useCallback(() => {
    const session = getManagerSession();
    if (!session) {
      navigate('/login', { replace: true });
      return;
    }
    const found = findUserById(session.user_id);
    if (!found || (id && found.mess_id !== id)) {
      navigate('/login', { replace: true });
      return;
    }
    const daysLeft = getUserDaysLeft(found);
    if (found.status !== 'approved' || daysLeft === null || daysLeft < 0) {
      clearManagerSession();
      navigate('/login', { replace: true });
      return;
    }
    setUser(found);
    setReady(true);
  }, [id, navigate]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkAllRead = useCallback(() => {
    if (!user) return;
    const updated = markAllNotificationsRead(user.id);
    if (updated) setUser(updated);
  }, [user]);

  const handleLogout = useCallback(() => {
    clearManagerSession();
    navigate('/login', { replace: true });
  }, [navigate]);

  return {
    user,
    messId: id || user?.mess_id || '',
    ready,
    refreshUser: load,
    handleMarkAllRead,
    handleLogout,
  };
}
