import { Heart, MessageCircle, Send, Bookmark, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, arrayUnion, arrayRemove, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';

const Home = () => {
  const [posts, setPosts] = useState([]);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState({});
  const [showComments, setShowComments] = useState({});
  const [activeStory, setActiveStory] = useState(null);
  const [storyProgress, setStoryProgress] = useState(0);
  const { currentUser } = useAuth();

  const mockStories = [
    { id: '1', username: 'alex_designer', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop', image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&fit=crop' },
    { id: '2', username: 'travel_bug', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&fit=crop' },
    { id: '3', username: 'tech_guru', avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=100&h=100&fit=crop', image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&fit=crop' },
  ];

  useEffect(() => {
    if (activeStory) {
      setStoryProgress(0);
      const timer = setInterval(() => {
        setStoryProgress(prev => {
          if (prev >= 100) {
            setActiveStory(null);
            return 100;
          }
          return prev + 1;
        });
      }, 50);
      return () => clearInterval(timer);
    }
  }, [activeStory]);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
      setPosts(postsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const createNotification = async (targetUserId, type, postId = null) => {
    if (!currentUser || targetUserId === currentUser.uid) return;
    try {
      await addDoc(collection(db, 'notifications'), {
        fromUserId: currentUser.uid,
        fromUsername: currentUser.displayName || 'User',
        fromAvatar: currentUser.photoURL || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + currentUser.uid,
        targetUserId: targetUserId,
        type: type, // 'like' or 'follow'
        postId: postId,
        isRead: false,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Error creating notification:", error);
    }
  };

  const toggleLike = async (postId, isLiked, postAuthorId) => {
    if (!currentUser) return;
    
    const postRef = doc(db, 'posts', postId);
    try {
      if (isLiked) {
        await updateDoc(postRef, {
          likes: arrayRemove(currentUser.uid)
        });
      } else {
        await updateDoc(postRef, {
          likes: arrayUnion(currentUser.uid)
        });
        // Trigger notification
        createNotification(postAuthorId, 'like', postId);
      }
    } catch (error) {
      console.error("Error toggling like:", error);
      toast.error('Failed to like post');
    }
  };

  const toggleSave = async (postId, isSaved) => {
    if (!currentUser) return;
    
    const userRef = doc(db, 'users', currentUser.uid);
    try {
      if (isSaved) {
        await updateDoc(userRef, {
          savedPosts: arrayRemove(postId)
        });
        toast.success('Post removed from saved');
      } else {
        await updateDoc(userRef, {
          savedPosts: arrayUnion(postId)
        });
        toast.success('Post saved!');
      }
    } catch (error) {
      console.error("Error toggling save:", error);
      toast.error('Failed to save post');
    }
  };

  const handleAddComment = async (e, postId) => {
    e.preventDefault();
    if (!currentUser || !commentText[postId]?.trim()) return;

    const newComment = {
      text: commentText[postId],
      username: currentUser.displayName || 'User',
      userId: currentUser.uid,
      createdAt: new Date().toISOString()
    };

    try {
      const postRef = doc(db, 'posts', postId);
      await updateDoc(postRef, {
        comments: arrayUnion(newComment)
      });
      setCommentText(prev => ({ ...prev, [postId]: '' }));
    } catch (error) {
      console.error("Error adding comment:", error);
      toast.error('Failed to post comment');
    }
  };

  const toggleCommentsVisibility = (postId) => {
    setShowComments(prev => ({ ...prev, [postId]: !prev[postId] }));
  };

  if (loading) {
    return (
      <div className="feed-container">
        <header className="page-header">
          <h2 className="page-title">Feed</h2>
        </header>
        <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {[1, 2].map(i => (
            <div key={i} style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '1.5rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--bg-tertiary)' }}></div>
                <div style={{ width: '100px', height: '16px', background: 'var(--bg-tertiary)', borderRadius: '4px' }}></div>
              </div>
              <div style={{ width: '100%', height: '400px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}></div>
            </div>
          ))}
          <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .5; } }`}</style>
        </div>
      </div>
    );
  }

  return (
    <div className="feed-container">
      {/* Story Viewer Overlay */}
      {activeStory && (
        <div style={{ position: 'fixed', inset: 0, background: 'black', zIndex: 1000, display: 'flex', flexDirection: 'column' }}>
          <div style={{ position: 'absolute', top: '10px', left: '10px', right: '10px', height: '2px', background: 'rgba(255,255,255,0.3)', borderRadius: '2px' }}>
            <div style={{ height: '100%', background: 'white', width: `${storyProgress}%`, transition: 'width 0.05s linear' }}></div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '20px' }}>
            <img src={activeStory.avatar} style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
            <span style={{ color: 'white', fontWeight: 'bold' }}>{activeStory.username}</span>
            <button onClick={() => setActiveStory(null)} style={{ marginLeft: 'auto', color: 'white' }}><X size={24} /></button>
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <img src={activeStory.image} style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: '8px' }} />
          </div>
        </div>
      )}

      <header className="page-header">
        <h2 className="page-title">MediaX</h2>
      </header>

      {/* Stories Bar */}
      <div style={{ display: 'flex', gap: '15px', padding: '15px', overflowX: 'auto', borderBottom: '1px solid var(--border-color)', scrollbarWidth: 'none' }}>
        {mockStories.map(story => (
          <div key={story.id} onClick={() => setActiveStory(story)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
            <div style={{ padding: '2px', borderRadius: '50%', background: 'var(--accent-gradient)' }}>
              <img src={story.avatar} style={{ width: '60px', height: '60px', borderRadius: '50%', border: '2px solid black' }} />
            </div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{story.username}</span>
          </div>
        ))}
      </div>

      <div className="posts-list">
        {posts.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No posts yet. Be the first to create one!
          </div>
        ) : (
          posts.map(post => {
            const isLiked = post.likes?.includes(currentUser?.uid);
            const isSaved = userData?.savedPosts?.includes(post.id);
            const comments = post.comments || [];
            
            return (
              <article key={post.id} className="post-card">
                <div className="post-header" style={{ cursor: 'pointer' }} onClick={() => window.location.href = `/profile/${post.authorId}`}>
                  <img src={post.authorAvatar} alt={post.authorUsername} className="post-avatar" />
                  <span className="post-author" style={{ textDecoration: 'none', color: 'inherit' }}>{post.authorUsername}</span>
                </div>
                
                <div className="post-image-container">
                  <img 
                    src={post.imageUrl} 
                    alt="Post content" 
                    className="post-image" 
                    loading="lazy" 
                    style={{ filter: post.filter || 'none' }}
                  />
                </div>
                
                <div className="post-actions">
                  <button 
                    className={`action-btn ${isLiked ? 'liked' : ''}`}
                    onClick={() => toggleLike(post.id, isLiked, post.authorId)}
                  >
                    <Heart size={24} fill={isLiked ? 'currentColor' : 'none'} />
                  </button>
                  <button className="action-btn" onClick={() => toggleCommentsVisibility(post.id)}>
                    <MessageCircle size={24} />
                  </button>
                  <button className="action-btn">
                    <Send size={24} />
                  </button>
                  <button 
                    className="action-btn" 
                    style={{marginLeft: 'auto'}}
                    onClick={() => toggleSave(post.id, isSaved)}
                  >
                    <Bookmark size={24} fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                </div>
                
                <div className="post-likes">
                  {post.likes?.length || 0} likes
                </div>
                
                <div className="post-caption">
                  <span className="post-caption-author">{post.authorUsername}</span>
                  {post.caption}
                </div>

                {/* Comments Section */}
                {comments.length > 0 && (
                  <button 
                    style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.5rem', background: 'none', border: 'none', cursor: 'pointer' }}
                    onClick={() => toggleCommentsVisibility(post.id)}
                  >
                    View all {comments.length} comments
                  </button>
                )}

                {showComments[post.id] && (
                  <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {comments.map((comment, idx) => (
                      <div key={idx} style={{ fontSize: '0.9rem' }}>
                        <span style={{ fontWeight: '600', marginRight: '0.5rem' }}>{comment.username}</span>
                        <span>{comment.text}</span>
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="post-time" style={{ marginTop: '0.5rem' }}>
                  {post.createdAt ? formatDistanceToNow(post.createdAt.toDate()) + ' AGO' : 'JUST NOW'}
                </div>

                {/* Add Comment Input */}
                <form 
                  onSubmit={(e) => handleAddComment(e, post.id)}
                  style={{ display: 'flex', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}
                >
                  <input 
                    type="text" 
                    placeholder="Add a comment..." 
                    value={commentText[post.id] || ''}
                    onChange={(e) => setCommentText(prev => ({ ...prev, [post.id]: e.target.value }))}
                    style={{ flex: 1, background: 'transparent', border: 'none', color: 'var(--text-primary)', outline: 'none' }}
                  />
                  <button 
                    type="submit" 
                    disabled={!commentText[post.id]?.trim()}
                    style={{ color: 'var(--accent-color)', fontWeight: '600', opacity: !commentText[post.id]?.trim() ? 0.5 : 1 }}
                  >
                    Post
                  </button>
                </form>

              </article>
            )
          })
        )}
      </div>
    </div>
  );
};

export default Home;
