import React, { useState, useEffect } from 'react';

function UserStatusModal({ userId, onClose, apiFetch, addToast }) {
  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/users/status/${userId}`);
      if (res.ok) {
        const data = await res.json();
        setStatusData(data);
      } else {
        const errData = await res.json().catch(() => ({}));
        addToast('error', 'Lỗi tải trạng thái', errData.detail || 'Không thể lấy trạng thái hoạt động.');
        onClose();
      }
    } catch (err) {
      console.error('Error fetching user status:', err);
      addToast('error', 'Lỗi kết nối', 'Không thể kết nối tới máy chủ.');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchStatus();
    }
  }, [userId]);

  if (!userId) return null;

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Chưa có dữ liệu';
    return new Date(dateStr).toLocaleString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-wrapper" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Trạng thái hoạt động</h3>
          <button className="modal-close-btn" onClick={onClose}>
            &times;
          </button>
        </div>
        <div className="modal-body">
          {loading && !statusData ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--primary-color)' }}>
              Đang tải dữ liệu trạng thái...
            </div>
          ) : statusData ? (
            <div className="status-details">
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
                <div style={{
                  padding: '0.75rem 1.5rem',
                  borderRadius: '30px',
                  backgroundColor: statusData.status === 'online' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  border: `1px solid ${statusData.status === 'online' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`
                }}>
                  <span className={`status-dot ${statusData.status === 'online' ? 'status-dot-online' : 'status-dot-offline'}`}></span>
                  <span style={{
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    fontSize: '0.9rem',
                    color: statusData.status === 'online' ? 'var(--success-color)' : 'var(--danger-color)'
                  }}>
                    {statusData.status === 'online' ? 'Đang hoạt động' : 'Đang ngoại tuyến'}
                  </span>
                </div>
              </div>

              <div className="status-item">
                <span className="status-label">Địa chỉ Email</span>
                <span className="status-value">{statusData.email}</span>
              </div>
              
              <div className="status-item">
                <span className="status-label">Mã ID User</span>
                <span className="status-value">#{statusData.id}</span>
              </div>

              <div className="status-item">
                <span className="status-label">Thời gian ở trạng thái này</span>
                <span className="status-value" style={{ color: 'var(--primary-color)', fontSize: '1.05rem' }}>
                  {statusData.duration_human}
                </span>
              </div>

              <div className="status-item">
                <span className="status-label">Thời điểm ghi nhận cuối</span>
                <span className="status-value">{formatDate(statusData.since)}</span>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-secondary)' }}>
              Không thể tải thông tin trạng thái hoạt động.
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button 
            className="btn btn-secondary" 
            onClick={fetchStatus} 
            disabled={loading}
            style={{ width: 'auto', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }}>
              <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
              <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>
              <path d="M16 16h5v5"/>
            </svg>
            Làm mới
          </button>
          <button className="btn btn-primary" onClick={onClose} style={{ width: 'auto', padding: '0.5rem 1.5rem' }}>
            Đóng
          </button>
        </div>
      </div>
      
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default UserStatusModal;
