import React from 'react';

function Profile({ user, setView, handleLogout }) {
  if (!user) return null;

  return (
    <div className="card profile-card">
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <div style={{
          width: '70px',
          height: '70px',
          borderRadius: '50%',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '1rem',
          color: 'var(--primary-color)'
        }}>
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </div>
        <h2 className="card-title" style={{ marginBottom: '0.25rem' }}>Thông tin cá nhân</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Quản lý chi tiết tài khoản của bạn</p>
      </div>

      <div className="profile-info">
        <div className="info-row">
          <span className="info-label">Địa chỉ Email</span>
          <span className="info-val">{user.email}</span>
        </div>
        <div className="info-row">
          <span className="info-label">Vai trò hệ thống</span>
          <span className="info-val">
            <span className={`badge ${user.role === 'admin' ? 'badge-danger' : 'badge-primary'}`}>
              {user.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}
            </span>
          </span>
        </div>
        <div className="info-row">
          <span className="info-label">Trạng thái</span>
          <span className="info-val">
            <span className={`badge ${user.is_active ? 'badge-success' : 'badge-danger'}`}>
              {user.is_active ? 'Đang hoạt động' : 'Bị vô hiệu'}
            </span>
          </span>
        </div>
        {user.created_at && (
          <div className="info-row">
            <span className="info-label">Ngày tham gia</span>
            <span className="info-val">
              {new Date(user.created_at).toLocaleDateString('vi-VN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </span>
          </div>
        )}
      </div>

      <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
        {user.role === 'admin' && (
          <button className="btn btn-primary" onClick={() => setView('admin')} style={{ flex: 1 }}>
            Đến trang Admin
          </button>
        )}
        <button className="btn btn-secondary" onClick={handleLogout} style={{ flex: 1, color: 'var(--danger-color)' }}>
          Đăng xuất tài khoản
        </button>
      </div>
    </div>
  );
}

export default Profile;
