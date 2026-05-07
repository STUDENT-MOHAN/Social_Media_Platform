import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import CreatePost from './pages/CreatePost';
import Profile from './pages/Profile';
import Explore from './pages/Explore';
import Notifications from './pages/Notifications';
import Messages from './pages/Messages';
import Seed from './pages/Seed';
import { useAuth } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';

import SplashScreen from './components/SplashScreen';

function App() {
  const { currentUser } = useAuth();
  const [showSplash, setShowSplash] = useState(true);
  const isAuthenticated = !!currentUser;

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  return (
    <>
      <Toaster position="top-center" toastOptions={{ style: { background: '#333', color: '#fff' } }} />
      <Router>
        <Routes>
          <Route path="/login" element={isAuthenticated ? <Navigate to="/" /> : <Login />} />
          <Route path="/register" element={isAuthenticated ? <Navigate to="/" /> : <Register />} />
          <Route path="/seed" element={<Seed />} />
          
          {/* Protected Routes layout */}
          <Route 
            path="/*" 
            element={
              isAuthenticated ? (
                <div className="app-container">
                  <Sidebar />
                  <main className="main-content">
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/create" element={<CreatePost />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/profile/:userId" element={<Profile />} />
                      <Route path="/explore" element={<Explore />} />
                      <Route path="/notifications" element={<Notifications />} />
                      <Route path="/messages" element={<Messages />} />
                    </Routes>
                  </main>
                </div>
              ) : (
                <Navigate to="/login" />
              )
            } 
          />
        </Routes>
      </Router>
    </>
  );
}

export default App;
