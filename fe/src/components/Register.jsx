import React, { useState } from 'react';

function Register({ handleRegister, setView, loading }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const onSubmit = (e) => {
    e.preventDefault();
    handleRegister(email, password, confirmPassword);
  };

  return (
    <div className="card">
      <h2 className="card-title">Đăng ký tài khoản</h2>
      <form onSubmit={onSubmit}>
        <div className="form-group">
          <label htmlFor="reg-email">Email</label>
          <input
            type="email"
            id="reg-email"
            placeholder="email-cua-ban@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="reg-pass">Mật khẩu</label>
          <div style={{ position: 'relative' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              id="reg-pass"
              placeholder="Tối thiểu 6 ký tự"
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
        <div className="form-group">
          <label htmlFor="reg-confirm">Xác nhận mật khẩu</label>
          <input
            type={showPassword ? 'text' : 'password'}
            id="reg-confirm"
            placeholder="Nhập lại mật khẩu"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }} disabled={loading}>
          {loading ? 'Đang xử lý...' : 'Tạo tài khoản mới'}
        </button>
        <div style={{ marginTop: '1.25rem', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Đã có tài khoản?{' '}
          <button 
            type="button" 
            onClick={() => setView('login')} 
            style={{ border: 'none', background: 'none', color: 'var(--primary-color)', fontWeight: '600', padding: 0 }}
          >
            Đăng nhập
          </button>
        </div>
      </form>
    </div>
  );
}

export default Register;
