import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Image, Upload } from 'lucide-react';
import { uploadToCloudinary } from '../utils/cloudinary';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const CreatePost = () => {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('none');
  
  const filters = [
    { name: 'None', value: 'none' },
    { name: 'Grayscale', value: 'grayscale(100%)' },
    { name: 'Sepia', value: 'sepia(100%)' },
    { name: 'Vintage', value: 'contrast(1.2) brightness(0.9) sepia(0.3)' },
    { name: 'High Contrast', value: 'contrast(1.5)' },
    { name: 'Cool', value: 'hue-rotate(30deg) saturate(1.2)' },
  ];

  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      // Create a local preview URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please select an image');
      setError('Please select an image');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      // 1. Upload image to Cloudinary
      const imageUrl = await uploadToCloudinary(file);
      
      // 2. Save post data to Firestore
      await addDoc(collection(db, 'posts'), {
        authorId: currentUser.uid,
        authorUsername: currentUser.displayName || 'Anonymous',
        authorAvatar: currentUser.photoURL || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + currentUser.uid,
        imageUrl: imageUrl,
        caption: caption,
        likes: [],
        filter: selectedFilter,
        createdAt: serverTimestamp()
      });

      toast.success('Post created successfully!');
      // 3. Redirect to home feed
      navigate('/');
    } catch (err) {
      toast.error('Failed to create post');
      setError('Failed to create post: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="feed-container">
      <header className="page-header">
        <h2 className="page-title">Create New Post</h2>
      </header>

      <div style={{ padding: '2rem' }}>
        <form onSubmit={handleSubmit} className="auth-form" style={{ maxWidth: '500px', margin: '0 auto' }}>
          <div 
            onClick={() => fileInputRef.current.click()}
            style={{ 
              width: '100%', 
              aspectRatio: '1/1', 
              background: 'var(--bg-secondary)', 
              borderRadius: 'var(--radius-lg)', 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              justifyContent: 'center', 
              cursor: 'pointer',
              overflow: 'hidden',
              border: '2px dashed var(--border-color)',
              position: 'relative'
            }}
          >
            {previewUrl ? (
              <img src={previewUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: selectedFilter }} />
            ) : (
              <>
                <Upload size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
                <p style={{ color: 'var(--text-secondary)' }}>Click to upload an image</p>
              </>
            )}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="image/*" 
              style={{ display: 'none' }} 
            />
          </div>

          {previewUrl && (
            <div style={{ marginTop: '1rem' }}>
              <p style={{ marginBottom: '0.5rem', fontWeight: 'bold' }}>Apply Filter:</p>
              <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '10px', scrollbarWidth: 'none' }}>
                {filters.map(filter => (
                  <button
                    key={filter.name}
                    type="button"
                    onClick={() => setSelectedFilter(filter.value)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 'var(--radius-full)',
                      background: selectedFilter === filter.value ? 'var(--accent-gradient)' : 'var(--bg-tertiary)',
                      color: 'white',
                      whiteSpace: 'nowrap',
                      fontSize: '0.8rem'
                    }}
                  >
                    {filter.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <textarea 
            placeholder="Write a caption..." 
            className="input-field"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            style={{ minHeight: '100px', resize: 'vertical', marginTop: '1rem' }}
          />

          <button 
            type="submit" 
            className="btn-primary" 
            disabled={loading}
            style={{ marginTop: '1rem' }}
          >
            {loading ? 'Sharing...' : 'Share Post'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreatePost;
