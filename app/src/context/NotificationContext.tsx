import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { notificationService } from '@/api/services/notificationService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface NotificationContextValue {
  unreadCount: number;
  refreshUnreadCount: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

const CUSTOMER_POLL_MS = 30000;
const ADMIN_POLL_MS = 12000;

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role } = useAuth();
  const { showToast } = useToast();
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const prevCountRef = useRef<number | null>(null);
  const mountedRef = useRef<boolean>(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    if (!user || !role) {
      if (mountedRef.current) {
        setUnreadCount(0);
        prevCountRef.current = null;
      }
      return;
    }

    try {
      const res = await notificationService.unreadCount();
      if (!mountedRef.current || !res.success || !res.data) return;

      const nextCount = res.data.unread_count;
      if (prevCountRef.current !== null && nextCount > prevCountRef.current) {
        showToast(
          role === 'admin'
            ? 'Customer cart or order activity detected!'
            : 'New order status update! Tap the bell to view.',
          'info'
        );
      }
      prevCountRef.current = nextCount;
      setUnreadCount(nextCount);
    } catch {
      // Silent background poll failure
    }
  }, [role, showToast, user]);

  useEffect(() => {
    if (!user || !role) {
      setUnreadCount(0);
      prevCountRef.current = null;
      return;
    }

    void refreshUnreadCount();
    const intervalMs = role === 'admin' ? ADMIN_POLL_MS : CUSTOMER_POLL_MS;
    const timer = setInterval(() => {
      void refreshUnreadCount();
    }, intervalMs);

    return () => {
      clearInterval(timer);
    };
  }, [refreshUnreadCount, role, user]);

  return (
    <NotificationContext.Provider value={{ unreadCount, refreshUnreadCount }}>
      {children}
    </NotificationContext.Provider>
  );
};

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return ctx;
}
