import { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { collection, query, where, orderBy, getDocs, doc, getDoc, updateDoc, arrayUnion, arrayRemove, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { Grid, Bookmark, Heart, UserPlus, UserMinus, X, Upload } from 'lucide-react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { uploadToCloudinary } from '../utils/cloudinary';

const Profile = () => {
  const { currentUser } = useAuth();
  const { userId } = useParams();
  const [posts, setPosts] = useState([]);
  const [savedPosts, setSavedPosts] = useState([]);
  const [activeTab, setActiveTab] = useState('posts');
  const [profileUser, setProfileUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Follow State
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  // Edit Profile State
  const [isEditing, setIsEditing] = useState(false);
  const [editBio, setEditBio] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editFile, setEditFile] = useState(null);
  const [editPreviewUrl, setEditPreviewUrl] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  const fileInputRef = useRef(null);

  const targetUserId = userId || currentUser?.uid;

  const fetchProfileData = async () => {
    if (!targetUserId) return;
    try {
      // Fetch User Info
      const userDoc = await getDoc(doc(db, 'users', targetUserId));
      let fetchedUser = null;
      if (userDoc.exists()) {
        fetchedUser = { uid: userDoc.id, ...userDoc.data() };
        setProfileUser(fetchedUser);
        setEditBio(fetchedUser.bio || '');
        setEditUsername(fetchedUser.username || fetchedUser.displayName || '');

        // Fetch Saved Posts if it's our own profile
        if (targetUserId === currentUser?.uid && fetchedUser.savedPosts?.length > 0) {
          // Firebase 'in' query has a limit of 30 items
          const limitedIds = fetchedUser.savedPosts.slice(0, 30);
          const savedQ = query(collection(db, 'posts'), where('__name__', 'in', limitedIds));
          const savedSnapshot = await getDocs(savedQ);
          setSavedPosts(savedSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }
      } else {
        fetchedUser = { uid: targetUserId, displayName: 'Unknown User', followers: [], following: [] };
        setProfileUser(fetchedUser);
      }

      // Check following status
      if (currentUser && targetUserId !== currentUser.uid) {
        setIsFollowing(fetchedUser.followers?.includes(currentUser.uid));
      }

      // Fetch Posts
      const q = query(
        collection(db, 'posts'),
        where('authorId', '==', targetUserId),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const userPosts = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPosts(userPosts);
    } catch (error) {
      console.error("Error fetching profile data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, [targetUserId, currentUser]);

  const createNotification = async (type) => {
    if (!currentUser || targetUserId === currentUser.uid) return;
    try {
      await addDoc(collection(db, 'notifications'), {
        fromUserId: currentUser.uid,
        fromUsername: currentUser.displayName || 'User',
        fromAvatar: currentUser.photoURL || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + currentUser.uid,
        targetUserId: targetUserId,
        type: type, // 'follow'
        isRead: false,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Error creating notification:", error);
    }
  };

  const handleFollowToggle = async () => {
    if (!currentUser || targetUserId === currentUser.uid) return;
    try {
      setFollowLoading(true);
      const targetUserRef = doc(db, 'users', targetUserId);
      const currentUserRef = doc(db, 'users', currentUser.uid);

      if (isFollowing) {
        await updateDoc(targetUserRef, { followers: arrayRemove(currentUser.uid) });
        await updateDoc(currentUserRef, { following: arrayRemove(targetUserId) });
        setIsFollowing(false);
        setProfileUser(prev => ({ ...prev, followers: prev.followers.filter(id => id !== currentUser.uid) }));
        toast.success(`Unfollowed ${profileUser.username || profileUser.displayName}`);
      } else {
        await updateDoc(targetUserRef, { followers: arrayUnion(currentUser.uid) });
        await updateDoc(currentUserRef, { following: arrayUnion(targetUserId) });
        setIsFollowing(true);
        setProfileUser(prev => ({ ...prev, followers: [...(prev.followers || []), currentUser.uid] }));
        toast.success(`Following ${profileUser.username || profileUser.displayName}`);
        // Trigger notification
        createNotification('follow');
      }
    } catch (error) {
      console.error("Error toggling follow:", error);
      toast.error('Failed to update follow status');
    } finally {
      setFollowLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setEditFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setEditPreviewUrl(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleEditProfile = async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    
    try {
      setEditLoading(true);
      let newPicUrl = profileUser.profilePic;

      if (editFile) {
        newPicUrl = await uploadToCloudinary(editFile);
      }

      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, {
        bio: editBio,
        username: editUsername,
        profilePic: newPicUrl
      });

      toast.success('Profile updated successfully!');
      setIsEditing(false);
      fetchProfileData(); // refresh data
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error('Failed to update profile');
    } finally {
      setEditLoading(false);
    }
  };

  if (!profileUser) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>;

  const isOwnProfile = currentUser?.uid === targetUserId;
  const displayPosts = activeTab === 'posts' ? posts : savedPosts;

  return (
    <div className="feed-container" style={{ position: 'relative' }}>
      
      {/* Edit Profile Modal */}
      {isEditing && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ background: 'var(--bg-primary)', width: '100%', maxWidth: '400px', padding: '2rem', borderRadius: 'var(--radius-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3>Edit Profile</h3>
              <button onClick={() => setIsEditing(false)} style={{ color: 'var(--text-primary)' }}><X size={24} /></button>
            </div>
            
            <form onSubmit={handleEditProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                <img 
                  src={editPreviewUrl || profileUser.profilePic || profileUser.photoURL || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + profileUser.uid} 
                  alt="Preview" 
                  style={{ width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover', background: 'var(--bg-tertiary)' }}
                />
                <button type="button" onClick={() => fileInputRef.current.click()} style={{ color: 'var(--accent-color)', fontWeight: '600' }}>
                  Change Profile Photo
                </button>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" style={{ display: 'none' }} />
              </div>

              <input 
                type="text" 
                placeholder="Username" 
                className="input-field" 
                value={editUsername} 
                onChange={e => setEditUsername(e.target.value)} 
                required 
              />
              
              <textarea 
                placeholder="Bio" 
                className="input-field" 
                value={editBio} 
                onChange={e => setEditBio(e.target.value)} 
                style={{ resize: 'vertical', minHeight: '80px' }} 
              />
              
              <button type="submit" className="btn-primary" disabled={editLoading} style={{ marginTop: '1rem' }}>
                {editLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      <header className="profile-header">
        <img 
          src={profileUser.photoURL || profileUser.profilePic || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + profileUser.uid} 
          alt="Profile" 
          className="profile-avatar"
        />
        <div className="profile-info">
          <div className="profile-actions">
            <h2 className="profile-username">{profileUser.displayName || profileUser.username || 'User'}</h2>
            {!isOwnProfile && currentUser && (
              <button 
                className={isFollowing ? "btn-secondary" : "btn-primary"} 
                onClick={handleFollowToggle}
                disabled={followLoading}
                style={{ padding: '6px 16px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                {isFollowing ? <><UserMinus size={16} /> Unfollow</> : <><UserPlus size={16} /> Follow</>}
              </button>
            )}
            {isOwnProfile && (
              <button className="btn-secondary" onClick={() => setIsEditing(true)} style={{ padding: '6px 16px' }}>
                Edit Profile
              </button>
            )}
          </div>
          <div className="profile-stats">
            <span><strong style={{ color: 'var(--text-primary)' }}>{posts.length}</strong> posts</span>
            <span><strong style={{ color: 'var(--text-primary)' }}>{profileUser.followers?.length || 0}</strong> followers</span>
            <span><strong style={{ color: 'var(--text-primary)' }}>{profileUser.following?.length || 0}</strong> following</span>
          </div>
          <p className="profile-bio">{profileUser.bio || 'Welcome to my MediaX profile! 🚀'}</p>
        </div>
      </header>

      <div style={{ display: 'flex', justifyContent: 'center', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ display: 'flex', gap: '3rem' }}>
          <button 
            onClick={() => setActiveTab('posts')}
            style={{ 
              padding: '1rem 0', 
              borderTop: activeTab === 'posts' ? '1px solid var(--text-primary)' : 'none', 
              color: activeTab === 'posts' ? 'var(--text-primary)' : 'var(--text-muted)', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem', 
              fontWeight: '600' 
            }}
          >
            <Grid size={16} /> POSTS
          </button>
          {isOwnProfile && (
            <button 
              onClick={() => setActiveTab('saved')}
              style={{ 
                padding: '1rem 0', 
                borderTop: activeTab === 'saved' ? '1px solid var(--text-primary)' : 'none', 
                color: activeTab === 'saved' ? 'var(--text-primary)' : 'var(--text-muted)', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.5rem', 
                fontWeight: '600' 
              }}
            >
              <Bookmark size={16} /> SAVED
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '2rem', textAlign: 'center' }}>Loading posts...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px', padding: '4px' }}>
          {displayPosts.map(post => (
            <div key={post.id} style={{ aspectRatio: '1/1', position: 'relative', background: 'var(--bg-secondary)', overflow: 'hidden', cursor: 'pointer' }} className="profile-post-grid-item">
              <img src={post.imageUrl} alt="Post" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', opacity: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1.5rem', color: 'white', transition: 'opacity 0.2s' }} 
                   onMouseEnter={e => e.currentTarget.style.opacity = 1}
                   onMouseLeave={e => e.currentTarget.style.opacity = 0}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Heart fill="white" /> {post.likes?.length || 0}
                </div>
              </div>
            </div>
          ))}
          {displayPosts.length === 0 && (
            <div style={{ gridColumn: '1 / -1', padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No {activeTab} posts yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Profile;
