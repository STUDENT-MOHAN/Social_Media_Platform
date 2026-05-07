import { NavLink } from 'react-router-dom';
import { Home, Search, PlusSquare, Heart, User, LogOut, MessageSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

const Sidebar = () => {
  const { logout, currentUser } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!currentUser) return;
    const q = query(
      collection(db, 'notifications'),
      where('targetUserId', '==', currentUser.uid),
      where('isRead', '==', false)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setUnreadCount(snapshot.size);
    });
    return () => unsubscribe();
  }, [currentUser]);

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">MediaX</div>
      
      <nav className="sidebar-nav">
        <NavLink 
          to="/" 
          className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
        >
          <Home size={24} />
          <span>Home</span>
        </NavLink>
        
        <NavLink 
          to="/explore" 
          className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
        >
          <Search size={24} />
          <span>Explore</span>
        </NavLink>
        
        <NavLink 
          to="/create" 
          className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
        >
          <PlusSquare size={24} />
          <span>Create</span>
        </NavLink>
        
        <NavLink 
          to="/notifications" 
          className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
        >
          <div style={{ position: 'relative' }}>
            <Heart size={24} />
            {unreadCount > 0 && (
              <div style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'var(--danger)', color: 'white', borderRadius: '50%', width: '16px', height: '16px', fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                {unreadCount}
              </div>
            )}
          </div>
          <span>Notifications</span>
        </NavLink>

        <NavLink 
          to="/messages" 
          className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
        >
          <MessageSquare size={24} />
          <span>Messages</span>
        </NavLink>
        
        <NavLink 
          to="/profile" 
          className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
        >
          <User size={24} />
          <span>Profile</span>
        </NavLink>
      </nav>

      <div style={{ marginTop: 'auto' }}>
        <button className="nav-item" onClick={logout} style={{ width: '100%', color: 'var(--danger)' }}>
          <LogOut size={24} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
