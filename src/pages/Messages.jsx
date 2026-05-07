import { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp, doc, getDocs, updateDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { Send, Search, MessageCircle } from 'lucide-react';

const Messages = () => {
  const { currentUser } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!currentUser) return;

    // Fetch existing conversations
    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', currentUser.uid),
      orderBy('lastMessageAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setConversations(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    if (!selectedChat) return;

    const q = query(
      collection(db, `chats/${selectedChat.id}/messages`),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => unsubscribe();
  }, [selectedChat]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSearch = async (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (val.length < 2) {
      setSearchResults([]);
      return;
    }
    
    // Simple user search
    const q = query(collection(db, 'users'), where('username', '>=', val.toLowerCase()));
    const snap = await getDocs(q);
    setSearchResults(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(u => u.id !== currentUser.uid));
  };

  const startChat = async (user) => {
    // Check if chat exists
    const existing = conversations.find(c => c.participants.includes(user.id));
    if (existing) {
      setSelectedChat(existing);
    } else {
      // Create new chat
      const newChat = {
        participants: [currentUser.uid, user.id],
        participantData: {
          [currentUser.uid]: { username: currentUser.displayName || 'Me', avatar: currentUser.photoURL },
          [user.id]: { username: user.username, avatar: user.profilePic || user.photoURL }
        },
        lastMessageAt: serverTimestamp(),
        lastMessageText: ''
      };
      const docRef = await addDoc(collection(db, 'chats'), newChat);
      setSelectedChat({ id: docRef.id, ...newChat });
    }
    setSearchQuery('');
    setSearchResults([]);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChat) return;

    const text = newMessage;
    setNewMessage('');

    try {
      await addDoc(collection(db, `chats/${selectedChat.id}/messages`), {
        text: text,
        senderId: currentUser.uid,
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, 'chats', selectedChat.id), {
        lastMessageAt: serverTimestamp(),
        lastMessageText: text
      });
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const getChatPartner = (chat) => {
    const partnerId = chat.participants.find(id => id !== currentUser.uid);
    return chat.participantData[partnerId];
  };

  return (
    <div className="app-container" style={{ height: '100vh', borderLeft: '1px solid var(--border-color)' }}>
      {/* Sidebar: Conversations List */}
      <div style={{ width: '350px', borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column' }}>
        <header style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
          <h2 style={{ marginBottom: '1rem' }}>Messages</h2>
          <div style={{ position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Search users..." 
              className="input-field" 
              value={searchQuery}
              onChange={handleSearch}
              style={{ paddingLeft: '40px', fontSize: '0.9rem', borderRadius: 'var(--radius-md)' }}
            />
            {searchResults.length > 0 && (
              <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--bg-secondary)', zIndex: 10, borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)', marginTop: '0.5rem', overflow: 'hidden' }}>
                {searchResults.map(user => (
                  <div key={user.id} onClick={() => startChat(user)} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px', cursor: 'pointer' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-tertiary)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <img src={user.profilePic || user.photoURL || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + user.id} style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
                    <span style={{ fontSize: '0.9rem' }}>{user.username}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </header>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {conversations.length === 0 && !loading && (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No conversations yet.</div>
          )}
          {conversations.map(chat => {
            const partner = getChatPartner(chat);
            return (
              <div 
                key={chat.id} 
                onClick={() => setSelectedChat(chat)}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '12px', 
                  padding: '1rem', 
                  cursor: 'pointer', 
                  background: selectedChat?.id === chat.id ? 'var(--bg-tertiary)' : 'transparent',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={e => selectedChat?.id !== chat.id && (e.currentTarget.style.background = 'var(--bg-secondary)')}
                onMouseLeave={e => selectedChat?.id !== chat.id && (e.currentTarget.style.background = 'transparent')}
              >
                <img src={partner.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + chat.id} style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover' }} />
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontWeight: '600' }}>{partner.username}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {chat.lastMessageText || 'No messages yet'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Chat Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
        {selectedChat ? (
          <>
            <header style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <img src={getChatPartner(selectedChat).avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + selectedChat.id} style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
              <span style={{ fontWeight: '700' }}>{getChatPartner(selectedChat).username}</span>
            </header>

            <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {messages.map(msg => (
                <div 
                  key={msg.id} 
                  style={{ 
                    alignSelf: msg.senderId === currentUser.uid ? 'flex-end' : 'flex-start',
                    maxWidth: '70%',
                    padding: '10px 14px',
                    borderRadius: '18px',
                    fontSize: '0.95rem',
                    background: msg.senderId === currentUser.uid ? 'var(--accent-gradient)' : 'var(--bg-tertiary)',
                    color: 'white'
                  }}
                >
                  {msg.text}
                </div>
              ))}
              <div ref={scrollRef} />
            </div>

            <form onSubmit={sendMessage} style={{ padding: '1.5rem', display: 'flex', gap: '12px' }}>
              <input 
                type="text" 
                className="input-field" 
                placeholder="Message..." 
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                style={{ borderRadius: 'var(--radius-full)', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
              />
              <button type="submit" className="btn-primary" style={{ padding: '10px', borderRadius: '50%', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Send size={20} />
              </button>
            </form>
          </>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            <div style={{ padding: '1.5rem', borderRadius: '50%', border: '2px solid var(--text-muted)', marginBottom: '1rem' }}>
              <MessageCircle size={48} />
            </div>
            <h3>Your Messages</h3>
            <p>Send private photos and messages to a friend.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;
