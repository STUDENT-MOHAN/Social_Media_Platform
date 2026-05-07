import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setLoading(true);
      await login(email, password);
      toast.success('Successfully logged in!');
      navigate('/');
    } catch (err) {
      setError('Failed to log in: ' + err.message);
      toast.error('Failed to log in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card glass-panel">
        <h1 className="auth-logo">MediaX</h1>
        
        {error && <div style={{color: 'var(--danger)', marginBottom: '1rem', padding: '10px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '4px'}}>{error}</div>}
        
        <form className="auth-form" onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email address"
            className="input-field"
            value={email || ''}
            onChange={(e) => setEmail?.(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            className="input-field"
            value={password || ''}
            onChange={(e) => setPassword?.(e.target.value)}
            required
          />
          <button type="submit" className="btn-primary">
            Log In
          </button>
        </form>
        
        <Link to="/register" className="auth-link">
          Don't have an account? Sign up
        </Link>
      </div>
    </div>
  );
};

export default Login;
