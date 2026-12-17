import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loginAdmin } from '../../services/api';

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await loginAdmin({ email, password });
      localStorage.setItem('adminToken', res.data.token);
      navigate('/admin/dashboard');
    } catch (err) {
      if (!err.response) {
        setErrorMsg('Unable to connect to the backend server. Please ensure the backend is active.');
      } else {
        setErrorMsg(err.response.data?.message || 'Invalid credentials. Please verify your email and password.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at top right, #1E293B 0%, #0F172A 55%, #090E1A 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      fontFamily: "'Montserrat', sans-serif"
    }}>
      <div style={{
        background: '#FFFFFF',
        borderRadius: '20px',
        padding: '44px 40px 36px',
        maxWidth: '440px',
        width: '100%',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        boxSizing: 'border-box'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            width: '62px',
            height: '62px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            fontSize: '1.75rem',
            margin: '0 auto 16px',
            boxShadow: '0 10px 24px rgba(217, 119, 6, 0.32)'
          }}>
            <i className="fas fa-crown"></i>
          </div>
          <h2 style={{
            fontSize: '1.7rem',
            fontWeight: '700',
            color: '#0F172A',
            margin: '0 0 6px',
            fontFamily: "'Playfair Display', serif",
            letterSpacing: '-0.01em'
          }}>
            Jodhpur Voyage
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#64748B', margin: 0, fontWeight: '500' }}>
            Administration &amp; Management Portal
          </p>
        </div>

        {errorMsg && (
          <div style={{
            padding: '12px 14px',
            background: '#FEF2F2',
            color: '#B91C1C',
            borderRadius: '10px',
            marginBottom: '22px',
            fontSize: '0.85rem',
            border: '1px solid #FECACA',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            lineHeight: '1.4'
          }}>
            <i className="fas fa-exclamation-triangle" style={{ fontSize: '1rem', flexShrink: 0 }}></i>
            <div>{errorMsg}</div>
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: '18px' }}>
            <label
              htmlFor="admin-email"
              style={{
                display: 'block',
                fontWeight: '600',
                color: '#1E293B',
                fontSize: '0.85rem',
                marginBottom: '7px'
              }}
            >
              Administrator Email
            </label>
            <div style={{ position: 'relative' }}>
              <i
                className="fas fa-envelope"
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94A3B8',
                  fontSize: '0.9rem',
                  pointerEvents: 'none'
                }}
              ></i>
              <input
                id="admin-email"
                type="email"
                required
                className="form-control"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '0 14px 0 42px',
                  height: '46px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.92rem',
                  color: '#0F172A',
                  background: '#F8FAFC',
                  outline: 'none'
                }}
                placeholder="admin@jodhpurvoyage.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div style={{ marginBottom: '26px' }}>
            <label
              htmlFor="admin-password"
              style={{
                display: 'block',
                fontWeight: '600',
                color: '#1E293B',
                fontSize: '0.85rem',
                marginBottom: '7px'
              }}
            >
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <i
                className="fas fa-lock"
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94A3B8',
                  fontSize: '0.9rem',
                  pointerEvents: 'none'
                }}
              ></i>
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                className="form-control"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '0 44px 0 42px',
                  height: '46px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.92rem',
                  color: '#0F172A',
                  background: '#F8FAFC',
                  outline: 'none'
                }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              height: '48px',
              fontSize: '0.95rem',
              fontWeight: '600',
              borderRadius: '10px',
              border: 'none',
              color: '#FFFFFF',
              background: loading
                ? '#5EEAD4'
                : 'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)',
              boxShadow: '0 6px 18px rgba(13, 148, 136, 0.35)',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              transition: 'transform 0.15s ease, box-shadow 0.15s ease'
            }}
          >
            {loading ? (
              <>
                <i className="fas fa-circle-notch fa-spin"></i>
                <span>Authenticating...</span>
              </>
            ) : (
              <>
                <i className="fas fa-sign-in-alt"></i>
                <span>Sign In to Admin Portal</span>
              </>
            )}
          </button>
        </form>

        <div style={{
          marginTop: '28px',
          paddingTop: '20px',
          borderTop: '1px solid #E2E8F0',
          textAlign: 'center',
          fontSize: '0.85rem'
        }}>
          <Link
            to="/"
            style={{
              color: '#0D9488',
              fontWeight: '600',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <i className="fas fa-arrow-left"></i>
            <span>Return to Public Website</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
