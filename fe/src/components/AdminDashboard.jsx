import React, { useState, useEffect } from 'react';
import UserStatusModal from './UserStatusModal';

function AdminDashboard({ currentUser, usersList, fetchAllUsers, setView, apiFetch, addToast, loading }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserIdForStatus, setSelectedUserIdForStatus] = useState(null);
  const [banLoading, setBanLoading] = useState({});

  // Tự động fetch danh sách user khi mount
  useEffect(() => {
    fetchAllUsers();
  }, []);

  // Xử lý ban user
  const handleBanUser = async (userToBan) => {
    if (userToBan.id === currentUser.id) {
      addToast('warning', 'Thao tác không hợp lệ', 'Bạn không thể tự ban bản thân.');
      return;
    }

    if (userToBan.role === 'admin') {
      addToast('warning', 'Thao tác không hợp lệ', 'Không thể ban quản trị viên khác.');
      return;
    }

    const confirmBan = window.confirm(
      `Bạn có chắc chắn muốn BAN người dùng "${userToBan.email}" không?\nTài khoản này sẽ bị ép đăng xuất ngay lập tức.`
    );

    if (!confirmBan) return;

    setBanLoading((prev) => ({ ...prev, [userToBan.id]: true }));
    try {
      const res = await apiFetch(`/users/ban/${userToBan.id}`, {
        method: 'POST',
      });
      const data = await res.json();

      if (res.ok) {
        addToast('success', 'Ban người dùng thành công', data.message || `Đã ban user ${userToBan.email}`);
        // Cập nhật lại danh sách người dùng
        fetchAllUsers();
      } else {
        addToast('error', 'Lỗi thao tác', data.detail || 'Không thể ban người dùng này.');
      }
    } catch (err) {
      console.error('Error banning user:', err);
      addToast('error', 'Lỗi kết nối', 'Không thể kết nối tới server.');
    } finally {
      setBanLoading((prev) => ({ ...prev, [userToBan.id]: false }));
    }
  };

  // Lọc danh sách user theo ô tìm kiếm
  const filteredUsers = usersList.filter(
    (u) =>
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1 className="admin-title">Quản trị người dùng</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Xem danh sách tài khoản đã đăng ký trong cơ sở dữ liệu và quản lý trạng thái
          </p>
        </div>
        <button
          className="btn btn-secondary btn-sm"
          onClick={fetchAllUsers}
          disabled={loading}
          style={{ width: 'auto', display: 'inline-flex', gap: '0.5rem', alignItems: 'center' }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }}
          >
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 16h5v5" />
          </svg>
          Tải lại danh sách
        </button>
      </div>

      <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem' }}>
        <input
          type="text"
          className="search-box"
          placeholder="Tìm kiếm theo email, vai trò..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Mã ID</th>
              <th>Địa chỉ Email</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th>Ngày đăng ký</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length > 0 ? (
              filteredUsers.map((item) => (
                <tr key={item.id}>
                  <td><strong>#{item.id}</strong></td>
                  <td>{item.email}</td>
                  <td>
                    <span className={`badge ${item.role === 'admin' ? 'badge-danger' : 'badge-primary'}`}>
                      {item.role === 'admin' ? 'Admin' : 'User'}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${item.is_active ? 'badge-success' : 'badge-danger'}`}>
                      {item.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td>
                    {item.created_at
                      ? new Date(item.created_at).toLocaleString('vi-VN', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                      : 'N/A'}
                  </td>
                  <td>
                    <div className="actions-cell">
                      <button
                        className="btn-action btn-action-primary"
                        onClick={() => setSelectedUserIdForStatus(item.id)}
                        title="Kiểm tra trạng thái hoạt động thực tế"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="16" x2="12" y2="12" />
                          <line x1="12" y1="8" x2="12.01" y2="8" />
                        </svg>
                        Trạng thái
                      </button>

                      <button
                        className="btn-action btn-action-danger"
                        onClick={() => handleBanUser(item)}
                        disabled={item.id === currentUser.id || item.role === 'admin' || banLoading[item.id]}
                        title={
                          item.id === currentUser.id
                            ? "Không thể ban chính mình"
                            : item.role === 'admin'
                              ? "Không thể ban admin khác"
                              : "Ban user này"
                        }
                      >
                        {banLoading[item.id] ? (
                          '...'
                        ) : (
                          <>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <circle cx="12" cy="12" r="10" />
                              <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                            </svg>
                            Ban
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6">
                  <div className="empty-state">
                    Không tìm thấy người dùng nào phù hợp.
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
        <button
          className="btn btn-secondary"
          onClick={() => setView('profile')}
          style={{ width: 'auto', padding: '0.6rem 2rem' }}
        >
          Quay lại Trang cá nhân
        </button>
      </div>

      {/* Modal kiểm tra trạng thái hoạt động */}
      {selectedUserIdForStatus && (
        <UserStatusModal
          userId={selectedUserIdForStatus}
          onClose={() => setSelectedUserIdForStatus(null)}
          apiFetch={apiFetch}
          addToast={addToast}
        />
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default AdminDashboard;
