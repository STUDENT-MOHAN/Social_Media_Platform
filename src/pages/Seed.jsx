import { useState } from 'react';
import { db } from '../firebase';
import { collection, setDoc, doc, addDoc, serverTimestamp } from 'firebase/firestore';
import toast from 'react-hot-toast';

const mockData = {
  user: {
    uid: 'dummy_user_123',
    username: 'alex_designer',
    email: 'alex@example.com',
    profilePic: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
    bio: 'Digital Artist & UX Designer 🎨\nBuilding the future of interfaces.\n📍 New York',
    followers: [],
    following: []
  },
  posts: [
    {
      imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
      caption: 'Exploring new fluid dynamics in 3D. The render times were insane but totally worth it! What do you guys think? 🎨✨ #3Dart #design',
      likes: ['user1', 'user2', 'user3', 'user4', 'user5']
    },
    {
      imageUrl: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
      caption: 'Late night coding sessions. Fuelled by espresso and synthwave. ☕💻 #codinglife #setup',
      likes: ['user2', 'user4']
    },
    {
      imageUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=800&q=80',
      caption: 'Retro vibes only. Found this beauty at a thrift shop today. 🕹️🎮',
      likes: ['user1', 'user3', 'user5', 'user6']
    }
  ]
};

const Seed = () => {
  const [loading, setLoading] = useState(false);

  const handleSeed = async () => {
    try {
      setLoading(true);
      
      // 1. Create Dummy User
      const userRef = doc(db, 'users', mockData.user.uid);
      await setDoc(userRef, {
        ...mockData.user,
        createdAt: new Date().toISOString()
      });

      // 2. Create Dummy Posts
      for (const post of mockData.posts) {
        await addDoc(collection(db, 'posts'), {
          authorId: mockData.user.uid,
          authorUsername: mockData.user.username,
          authorAvatar: mockData.user.profilePic,
          imageUrl: post.imageUrl,
          caption: post.caption,
          likes: post.likes,
          comments: [
            {
              userId: 'random',
              username: 'fan_boy',
              text: 'This is incredible! 🔥',
              createdAt: new Date().toISOString()
            }
          ],
          createdAt: serverTimestamp()
        });
      }

      toast.success('Database successfully seeded with dummy account and posts!');
    } catch (error) {
      console.error('Error seeding DB:', error);
      toast.error('Failed to seed database');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column', gap: '2rem' }}>
      <h1>Database Seeder</h1>
      <p style={{ color: 'var(--text-secondary)' }}>Click the button below to inject dummy data into Firestore.</p>
      <button 
        className="btn-primary" 
        onClick={handleSeed}
        disabled={loading}
      >
        {loading ? 'Seeding...' : 'Inject Dummy Data'}
      </button>
    </div>
  );
};

export default Seed;
