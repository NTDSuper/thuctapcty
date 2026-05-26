import { useState, useEffect } from 'react';
import './App.css';

// Import Components
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import Login from './components/Login';
import Register from './components/Register';
import Profile from './components/Profile';
import AdminDashboard from './components/AdminDashboard';

const API_BASE_URL = 'http://localhost:8000';

function App() {
  const [view, setView] = useState('login'); // login, register, profile, admin
  const [user, setUser] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [loading, setLoading] = useState(false);

  // Toast helper
  const addToast = (type, title, message) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Helper fetch function with auto refresh token logic
  const apiFetch = async (endpoint, options = {}) => {
    let accessToken = localStorage.getItem('access_token');
    
    if (!options.headers) {
      options.headers = {};
    }
    
    if (!options.headers['Content-Type'] && !(options.body instanceof FormData)) {
      options.headers['Content-Type'] = 'application/json';
    }

    if (accessToken) {
      options.headers['Authorization'] = `Bearer ${accessToken}`;
    }

    // Luôn gửi kèm credentials để trình duyệt gửi Cookie
    options.credentials = 'include';

    try {
      let response = await fetch(`${API_BASE_URL}${endpoint}`, options);

      // If token expired (401), try refreshing (avoid recursion if refresh itself fails)
      if (response.status === 401 && endpoint !== '/login' && endpoint !== '/register' && endpoint !== '/token/refresh') {
        console.log('Access token expired, attempting to refresh token via Cookie...');
        try {
          const refreshRes = await fetch(`${API_BASE_URL}/token/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include', // Trình duyệt tự gửi Cookie refresh_token đi kèm
          });

          if (refreshRes.ok) {
            const data = await refreshRes.json();
            localStorage.setItem('access_token', data.access_token);
            console.log('Token refreshed successfully!');
            
            // Retry the original request
            options.headers['Authorization'] = `Bearer ${data.access_token}`;
            response = await fetch(`${API_BASE_URL}${endpoint}`, options);
          } else {
            console.warn('Refresh token is invalid or expired. Logging out.');
            handleLocalLogout();
            addToast('error', 'Phiên làm việc hết hạn', 'Vui lòng đăng nhập lại.');
            return response;
          }
        } catch (refreshErr) {
          console.error('Error refreshing token:', refreshErr);
          handleLocalLogout();
          return response;
        }
      }
      return response;
    } catch (error) {
      console.error('API request error:', error);
      addToast('error', 'Lỗi kết nối', 'Không thể kết nối tới server.');
      throw error;
    }
  };

  // Fetch current user details
  const fetchCurrentUser = async () => {
    const accessToken = localStorage.getItem('access_token');
    if (!accessToken) return;

    setLoading(true);
    try {
      const res = await apiFetch('/users/me');
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        setView('profile');
      } else {
        handleLocalLogout();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch all users for Admin
  const fetchAllUsers = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/users/all');
      if (res.ok) {
        const data = await res.json();
        setUsersList(data);
      } else {
        const errData = await res.json().catch(() => ({}));
        addToast('error', 'Lỗi truy cập', errData.detail || 'Không có quyền xem danh sách người dùng.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Run on mount to check active session
  useEffect(() => {
    fetchCurrentUser();
  }, []);

  // Handle local logout cleanup
  const handleLocalLogout = () => {
    localStorage.removeItem('access_token');
    setUser(null);
    setUsersList([]);
    setView('login');
  };

  // Login handler
  const handleLogin = async (email, password) => {
    if (!email || !password) {
      addToast('warning', 'Yêu cầu điền đủ thông tin', 'Vui lòng nhập email và mật khẩu.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('access_token', data.access_token);
        
        addToast('success', 'Đăng nhập thành công', 'Chào mừng bạn quay trở lại!');
        
        // Fetch current user details to view profile
        await fetchCurrentUser();
      } else {
        addToast('error', 'Đăng nhập thất bại', data.detail || 'Email hoặc mật khẩu không chính xác.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Register handler
  const handleRegister = async (email, password, confirmPassword) => {
    if (!email || !password || !confirmPassword) {
      addToast('warning', 'Yêu cầu điền đủ thông tin', 'Vui lòng nhập tất cả các trường.');
      return;
    }

    if (password !== confirmPassword) {
      addToast('error', 'Mật khẩu không khớp', 'Mật khẩu xác nhận phải trùng với mật khẩu.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/register', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (res.ok) {
        addToast('success', 'Đăng ký thành công', 'Tài khoản của bạn đã được tạo. Vui lòng đăng nhập!');
        setView('login');
      } else {
        addToast('error', 'Đăng ký thất bại', data.detail || 'Có lỗi xảy ra trong quá trình đăng ký.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Logout handler
  const handleLogout = async () => {
    setLoading(true);
    try {
      // Hit logout endpoint on server to revoke refresh token
      await apiFetch('/logout', { method: 'POST' });
    } catch (err) {
      console.error('Server logout warning:', err);
    } finally {
      handleLocalLogout();
      addToast('success', 'Đăng xuất', 'Bạn đã đăng xuất khỏi hệ thống.');
      setLoading(false);
    }
  };

  return (
    <>
      {/* Toast Notification Component */}
      <Toast toasts={toasts} removeToast={removeToast} />

      {/* Navigation Bar Component */}
      <Navbar user={user} view={view} setView={setView} handleLogout={handleLogout} />

      {/* Main Container */}
      <main className="container">
        {loading && (
          <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--primary-color)', fontWeight: '600' }}>
            Đang xử lý dữ liệu...
          </div>
        )}

        {/* View Router */}
        
        {/* LOGIN VIEW */}
        {view === 'login' && !user && (
          <Login handleLogin={handleLogin} setView={setView} loading={loading} />
        )}

        {/* REGISTER VIEW */}
        {view === 'register' && !user && (
          <Register handleRegister={handleRegister} setView={setView} loading={loading} />
        )}

        {/* PROFILE VIEW */}
        {view === 'profile' && user && (
          <Profile user={user} setView={setView} handleLogout={handleLogout} />
        )}

        {/* ADMIN DASHBOARD VIEW */}
        {view === 'admin' && user && user.role === 'admin' && (
          <AdminDashboard 
            currentUser={user}
            usersList={usersList}
            fetchAllUsers={fetchAllUsers}
            setView={setView}
            apiFetch={apiFetch}
            addToast={addToast}
            loading={loading}
          />
        )}
      </main>
    </>
  );
}

export default App;
