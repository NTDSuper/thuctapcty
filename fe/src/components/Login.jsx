import React, { useState } from 'react';

function Login({ handleLogin, setView, loading }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const onSubmit = (e) => {
    e.preventDefault();
    handleLogin(email, password);
  };

  return (
    <div className="card">
      <h2 className="card-title">Đăng nhập tài khoản</h2>
      <form onSubmit={onSubmit}>
        <div className="form-group">
          <label htmlFor="login-email">Email</label>
          <input
            type="email"
            id="login-email"
            placeholder="nhap-email@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="login-pass">Mật khẩu</label>
          <div style={{ position: 'relative' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              id="login-pass"
              placeholder="Nhập mật khẩu"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                border: 'none',
                background: 'none',
                fontSize: '0.85rem',
                color: 'var(--text-secondary)',
              }}
            >
              {showPassword ? 'Ẩn' : 'Hiện'}
            </button>
          </div>
        </div>
        <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }} disabled={loading}>
          {loading ? 'Đang xử lý...' : 'Xác nhận Đăng nhập'}
        </button>
        <div style={{ marginTop: '1.25rem', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Chưa có tài khoản?{' '}
          <button 
            type="button" 
            onClick={() => setView('register')} 
            style={{ border: 'none', background: 'none', color: 'var(--primary-color)', fontWeight: '600', padding: 0 }}
          >
            Đăng ký ngay
          </button>
        </div>
      </form>
    </div>
  );
}

export default Login;
