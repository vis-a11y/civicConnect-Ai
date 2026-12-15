import { useEffect, useState, useCallback } from 'react';
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification
} from '../../api/notifications';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import {
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  AlertTriangle,
  Info,
  Trash2,
  MessageSquare,
  GitBranch,
  Loader2,
  RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';

function getNotificationVariant(type) {
  if (type === 'Alert') return 'warning';
  if (type === 'StatusUpdate') return 'success';
  if (type === 'Assignment') return 'primary';
  if (type === 'Comment' || type === 'System') return 'ai';
  return 'default';
}

function NotificationIcon({ type }) {
  if (type === 'Alert') return <AlertTriangle className="h-5 w-5 text-warning" />;
  if (type === 'StatusUpdate') return <CheckCircle2 className="h-5 w-5 text-success" />;
  if (type === 'Assignment') return <GitBranch className="h-5 w-5 text-primary" />;
  if (type === 'Comment') return <MessageSquare className="h-5 w-5 text-ai" />;
  if (type === 'System') return <Info className="h-5 w-5 text-ai" />;
  return <BellRing className="h-5 w-5 text-primary" />;
}

export default function NotificationsManager() {
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getNotifications();
      setNotifications(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Failed to load notifications');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const isUnread = (n) => !n.read && n.status !== 'Read';
  const unreadCount = notifications.filter(isUnread).length;
  const displayed = filter === 'UNREAD' ? notifications.filter(isUnread) : notifications;

  const handleMarkRead = async (id) => {
    try {
      await markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true, status: 'Read' } : n))
      );
      window.dispatchEvent(new Event('notifications-updated'));
    } catch {
      toast.error('Failed to update notification');
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true, status: 'Read' })));
      window.dispatchEvent(new Event('notifications-updated'));
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to mark all as read');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      window.dispatchEvent(new Event('notifications-updated'));
      toast.success('Notification deleted');
    } catch {
      toast.error('Failed to delete notification');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Bell className="h-8 w-8 text-primary" />
            Notification Hub
          </h1>
          <p className="text-gray-400">Manage system alerts, routing updates, and replies.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-black/20 p-1 rounded-lg border border-white/10 flex">
            <button
              type="button"
              onClick={() => setFilter('ALL')}
              className={`px-3 py-1.5 rounded text-xs font-medium ${
                filter === 'ALL' ? 'bg-primary text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('UNREAD')}
              className={`px-3 py-1.5 rounded text-xs font-medium ${
                filter === 'UNREAD' ? 'bg-primary text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAll} className="gap-2 text-xs">
              <Check className="h-4 w-4" />
              Mark all read
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={loadNotifications} className="gap-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-4">
          {displayed.map((notification) => {
            const unread = isUnread(notification);
            return (
              <Card
                key={notification._id}
                className={`p-4 flex gap-4 items-start border-l-4 ${
                  unread ? 'border-l-primary bg-primary/5' : 'border-l-transparent bg-surface/30 opacity-75'
                }`}
              >
                <div className="p-2 rounded-full bg-surface">
                  <NotificationIcon type={notification.type} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      {notification.title && (
                        <p className="text-xs font-semibold text-primaryFocus mb-0.5">{notification.title}</p>
                      )}
                      <p className={`text-sm ${unread ? 'text-white font-medium' : 'text-gray-300'}`}>
                        {notification.message}
                      </p>
                    </div>
                    <span className="text-xs text-gray-500 whitespace-nowrap ml-4">
                      {new Date(notification.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <Badge variant={getNotificationVariant(notification.type)}>{notification.type || 'System'}</Badge>

                    <div className="flex items-center gap-3">
                      {unread && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(notification._id)}
                          className="text-xs text-primary hover:text-primaryFocus flex items-center gap-1"
                        >
                          <Check className="h-3 w-3" /> Mark read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(notification._id)}
                        className="text-xs text-gray-500 hover:text-danger"
                        title="Delete notification"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}

          {displayed.length === 0 && (
            <div className="text-center py-12">
              <Bell className="h-12 w-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400">
                {filter === 'UNREAD' ? 'No unread notifications.' : "You're all caught up!"}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
