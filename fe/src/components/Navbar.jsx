import React from 'react';

function Navbar({ user, view, setView, handleLogout }) {
  return (
    <nav className="navbar">
      <div className="brand" onClick={() => setView(user ? 'profile' : 'login')} style={{ cursor: 'pointer' }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--primary-color)' }}>
          <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
        </svg>
        Auth System
      </div>
      <div className="nav-links">
        {!user ? (
          <>
            <button 
              className={`nav-link ${view === 'login' ? 'active' : ''}`}
              onClick={() => setView('login')}
            >
              Đăng nhập
            </button>
            <button 
              className={`nav-link ${view === 'register' ? 'active' : ''}`}
              onClick={() => setView('register')}
            >
              Đăng ký
            </button>
          </>
        ) : (
          <>
            <button 
              className={`nav-link ${view === 'profile' ? 'active' : ''}`}
              onClick={() => setView('profile')}
            >
              Trang cá nhân
            </button>
            
            {user.role === 'admin' && (
              <button 
                className={`nav-link ${view === 'admin' ? 'active' : ''}`}
                onClick={() => setView('admin')}
              >
                Quản lý Admin
              </button>
            )}
            
            <button className="nav-link" onClick={handleLogout} style={{ color: 'var(--danger-color)' }}>
              Đăng xuất
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
