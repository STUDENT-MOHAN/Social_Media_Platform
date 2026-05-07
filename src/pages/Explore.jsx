import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { Search, Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Explore = () => {
  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch posts for masonry
        const qPosts = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
        const postsSnapshot = await getDocs(qPosts);
        setPosts(postsSnapshot.docs.map(d => ({ id: d.id, ...d.data() })));

        // Fetch users for local search filtering
        const qUsers = query(collection(db, 'users'));
        const usersSnapshot = await getDocs(qUsers);
        setUsers(usersSnapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (error) {
        console.error("Error fetching explore data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const searchResults = searchQuery.trim() === '' 
    ? [] 
    : users.filter(u => 
        u.username?.toLowerCase().includes(searchQuery.toLowerCase()) || 
        u.displayName?.toLowerCase().includes(searchQuery.toLowerCase())
      );

  return (
    <div className="feed-container">
      <header className="page-header" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.5rem', position: 'relative', zIndex: 10 }}>
        <div style={{ position: 'relative' }}>
          <Search size={20} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder="Search users..." 
            className="input-field"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '40px', borderRadius: 'var(--radius-full)', background: 'var(--bg-tertiary)', border: 'none' }}
          />
          
          {/* Search Results Dropdown */}
          {searchQuery.trim() !== '' && (
            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '0.5rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', padding: '0.5rem', boxShadow: '0 4px 12px rgba(0,0,0,0.5)', zIndex: 20 }}>
              {searchResults.length === 0 ? (
                <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>No users found</div>
              ) : (
                searchResults.map(user => (
                  <div 
                    key={user.id} 
                    onClick={() => navigate(`/profile/${user.id}`)}
                    style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.5rem', cursor: 'pointer', borderRadius: 'var(--radius-sm)', transition: 'background 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-tertiary)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <img 
                      src={user.profilePic || user.photoURL || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + user.id} 
                      alt={user.username} 
                      style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} 
                    />
                    <div>
                      <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{user.username || user.displayName}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{user.followers?.length || 0} followers</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </header>

      {loading ? (
        <div style={{ padding: '2rem', textAlign: 'center' }}>Loading explore grid...</div>
      ) : (
        <div style={{ 
          columnCount: 3, 
          columnGap: '1rem', 
          padding: '1rem',
          '@media (max-width: 768px)': { columnCount: 2 } 
        }} className="masonry-grid">
          <style>{`
            .masonry-grid { column-count: 3; column-gap: 4px; padding: 4px; }
            @media (max-width: 768px) { .masonry-grid { column-count: 2; } }
            .masonry-item { break-inside: avoid; margin-bottom: 4px; position: relative; cursor: pointer; }
            .masonry-item img { width: 100%; display: block; border-radius: 0; }
            .masonry-overlay { position: absolute; inset: 0; background: rgba(0,0,0,0.4); opacity: 0; display: flex; align-items: center; justify-content: center; gap: 1rem; color: white; transition: opacity 0.2s; }
            .masonry-item:hover .masonry-overlay { opacity: 1; }
          `}</style>
          
          {posts.map(post => (
            <div key={post.id} className="masonry-item" onClick={() => navigate(`/profile/${post.authorId}`)}>
              <img src={post.imageUrl} alt="Explore post" loading="lazy" />
              <div className="masonry-overlay">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold' }}>
                  <Heart fill="white" size={20} /> {post.likes?.length || 0}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Explore;
