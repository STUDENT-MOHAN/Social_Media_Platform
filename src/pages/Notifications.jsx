import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { Heart, UserPlus, MessageCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser) return;

    const q = query(
      collection(db, 'notifications'),
      where('targetUserId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setNotifications(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
      
      // Mark as read after 2 seconds
      snapshot.docs.forEach(async (d) => {
        if (!d.data().isRead) {
          setTimeout(async () => {
            await updateDoc(doc(db, 'notifications', d.id), { isRead: true });
          }, 2000);
        }
      });
    });

    return () => unsubscribe();
  }, [currentUser]);

  const renderNotificationText = (notif) => {
    switch (notif.type) {
      case 'like':
        return 'liked your post.';
      case 'follow':
        return 'started following you.';
      case 'comment':
        return 'commented on your post.';
      default:
        return 'interacted with you.';
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'like':
        return <Heart size={16} fill="#ef4444" color="#ef4444" />;
      case 'follow':
        return <UserPlus size={16} color="#3b82f6" />;
      case 'comment':
        return <MessageCircle size={16} color="#22c55e" />;
      default:
        return <Heart size={16} />;
    }
  };

  return (
    <div className="feed-container">
      <header className="page-header">
        <h2 className="page-title">Notifications</h2>
      </header>

      {loading ? (
        <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {notifications.length === 0 ? (
            <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No notifications yet.
            </div>
          ) : (
            notifications.map(notif => (
              <div 
                key={notif.id} 
                onClick={() => navigate(notif.postId ? `/profile/${currentUser.uid}` : `/profile/${notif.fromUserId}`)}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '1rem', 
                  padding: '1rem 1.5rem', 
                  borderBottom: '1px solid var(--border-color)',
                  background: notif.isRead ? 'transparent' : 'rgba(59, 130, 246, 0.05)',
                  cursor: 'pointer',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
                onMouseLeave={e => e.currentTarget.style.background = notif.isRead ? 'transparent' : 'rgba(59, 130, 246, 0.05)'}
              >
                <div style={{ position: 'relative' }}>
                  <img 
                    src={notif.fromAvatar} 
                    alt={notif.fromUsername} 
                    style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover' }} 
                  />
                  <div style={{ position: 'absolute', bottom: '-2px', right: '-2px', background: 'var(--bg-primary)', borderRadius: '50%', padding: '2px' }}>
                    {getIcon(notif.type)}
                  </div>
                </div>
                
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.95rem' }}>
                    <span style={{ fontWeight: '700' }}>{notif.fromUsername}</span> {renderNotificationText(notif)}
                  </p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {notif.createdAt ? formatDistanceToNow(notif.createdAt.toDate()) + ' ago' : 'Just now'}
                  </p>
                </div>

                {!notif.isRead && (
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-color)' }}></div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default Notifications;
