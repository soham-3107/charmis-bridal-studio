import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Phone, User, ShieldCheck, ArrowRight, RefreshCw } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function LoginModal({ onLoginSuccess }) {
  const [step, setStep] = useState(1); // 1: Info, 2: OTP
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(30);

  const otpRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];

  // Countdown timer for Resend OTP
  useEffect(() => {
    let timer;
    if (step === 2 && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [step, countdown]);

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      setError('Please enter a 10-digit phone number.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone })
      });
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to send OTP');
      }

      setStep(2);
      setCountdown(30);
    } catch (err) {
      setError(err.message || 'Server connection error.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (isNaN(Number(value))) return; // only numbers

    const newOtp = [...otp];
    newOtp[index] = value.substring(value.length - 1); // take last character
    setOtp(newOtp);
    setError('');

    // Focus next input
    if (value && index < 3) {
      otpRefs[index + 1].current.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    // Focus previous on backspace
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs[index - 1].current.focus();
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError('');
    
    const enteredOtp = otp.join('');
    if (enteredOtp.length < 4) {
      setError('Please enter the full 4-digit code.');
      return;
    }

    setLoading(true);

    const cleanPhone = phone.replace(/\D/g, '').slice(-10);

    try {
      const response = await fetch(`${API_BASE}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone, code: enteredOtp, name: name.trim() })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Invalid OTP code.');
      }

      onLoginSuccess(data.user, data.token);
    } catch (err) {
      setError(err.message || 'OTP verification failed.');
      setOtp(['', '', '', '']);
      if (otpRefs[0].current) {
        otpRefs[0].current.focus();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setCountdown(30);
    setOtp(['', '', '', '']);
    setError('');
    
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);

    try {
      const response = await fetch(`${API_BASE}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to resend OTP');
      }
    } catch (err) {
      setError(err.message || 'Failed to resend OTP.');
    }
  };

  return (
    <div className="login-overlay">
      <div className="login-card animate-scale-in">
        <div className="login-logo-placeholder">
          <Sparkles size={36} />
        </div>
        
        <h2 className="login-title">Charmis Bridal Studio</h2>
        <p className="login-desc">Salon & Makeup Academy, Old Panvel</p>

        {error && (
          <div style={{ color: '#D62828', fontSize: '0.8rem', marginBottom: '1rem', backgroundColor: '#FFEBEB', padding: '0.5rem', borderRadius: '4px', border: '1px solid #FFC9C9', fontWeight: 500 }}>
            {error}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleSendOTP} className="login-form">
            <div className="form-group">
              <label className="form-label" htmlFor="login-name">Name</label>
              <div style={{ position: 'relative' }}>
                <User size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  id="login-name"
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '2.5rem' }}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-phone">Phone Number</label>
              <div style={{ position: 'relative' }}>
                <Phone size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <span style={{ position: 'absolute', left: '2.5rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-main)', fontSize: '0.95rem', fontWeight: 500 }}>+91</span>
                <input
                  id="login-phone"
                  type="tel"
                  placeholder="98765 43210"
                  value={phone}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '');
                    const clean = raw.length > 10 ? raw.slice(-10) : raw;
                    setPhone(clean);
                  }}
                  className="form-input"
                  style={{ paddingLeft: '5rem' }}
                  required
                />
              </div>
            </div>

            <button type="submit" className="login-submit-btn" disabled={loading}>
              {loading ? (
                <>Sending OTP...</>
              ) : (
                <>
                  Get OTP Code <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOTP} className="login-form">
            {import.meta.env.DEV && (
              <div className="otp-demo-alert">
                <ShieldCheck size={16} />
                <span>Demo OTP code is <strong>1234</strong></span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" style={{ textAlign: 'center', display: 'block', marginBottom: '0.5rem' }}>
                Enter OTP sent to +91 {phone}
              </label>
              <div className="otp-box-container">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={otpRefs[idx]}
                    type="text"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    className="otp-input-box"
                    required
                  />
                ))}
              </div>
            </div>

            <button type="submit" className="login-submit-btn" disabled={loading} style={{ marginTop: '1rem' }}>
              {loading ? <>Verifying...</> : <>Verify & Login</>}
            </button>

            <div style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.8rem' }}>
              {countdown > 0 ? (
                <span style={{ color: 'var(--text-muted)' }}>Resend code in {countdown}s</span>
              ) : (
                <button 
                  type="button" 
                  onClick={handleResend}
                  style={{ color: 'var(--primary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                >
                  <RefreshCw size={12} /> Resend OTP
                </button>
              )}
            </div>

            <button 
              type="button" 
              onClick={() => { setStep(1); setError(''); }}
              style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', width: '100%', marginTop: '0.75rem', textDecoration: 'underline' }}
            >
              Change Phone Number
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
