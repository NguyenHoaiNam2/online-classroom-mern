import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [lockFilter, setLockFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({ userCode: '', name: '', email: '', password: '', role: 'student' });
  const [resetUserId, setResetUserId] = useState(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');

  useEffect(() => {
    fetchUsers();
  }, [page, search, roleFilter, lockFilter]);

  async function fetchUsers() {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (search) params.search = search;
      if (roleFilter) params.role = roleFilter;
      if (lockFilter) params.isLocked = lockFilter === 'true';
      const res = await adminApi.getUsers(params);
      const data = res.data?.data || {};
      setUsers(data.users || data || []);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingUser) {
        await adminApi.updateUser(editingUser._id, { userCode: formData.userCode, name: formData.name, role: formData.role });
      } else {
        await adminApi.createUser(formData);
      }
      setShowModal(false);
      fetchUsers();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetPassword(id) {
    setResetUserId(id);
    setResetPasswordValue('');
  }

  async function submitResetPassword(e) {
    e.preventDefault();
    if (!resetUserId || !resetPasswordValue) return;
    setSubmitting(true);
    try {
      await adminApi.resetUserPassword(resetUserId, resetPasswordValue);
      setResetUserId(null);
      setResetPasswordValue('');
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleLock(user) {
    try {
      await adminApi.toggleUserLock(user._id, !user.isLocked);
      fetchUsers();
    } catch (err) {
      alert(err.message);
    }
  }

  function openCreateModal() {
    setEditingUser(null);
    setFormData({ userCode: '', name: '', email: '', password: '', role: 'student' });
    setShowModal(true);
  }

  function openEditModal(user) {
    setEditingUser(user);
    setFormData({ userCode: user.userCode, name: user.name, email: user.email, password: '', role: user.role });
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingUser(null);
  }

  const columns = [
    { key: 'userCode', label: 'Mã user' },
    { key: 'name', label: 'Họ tên' },
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Vai trò' },
    { key: 'isLocked', label: 'Trạng thái' },
    { key: 'actions', label: 'Thao tác' }
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">Quản lý Người dùng</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Tạo, sửa, khóa/mở tài khoản Giảng viên và Sinh viên.</p>
        </div>
        <button onClick={openCreateModal} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md shadow-sm hover:opacity-90 active:scale-[0.98] transition-all">
          <span className="material-symbols-outlined text-[20px]">person_add</span>
          <span>+ Tạo tài khoản mới</span>
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">search</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo mã, tên, email..."
              className="w-full h-11 pl-10 pr-4 bg-surface-container-lowest rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container/20 transition-all shadow-sm"
            />
          </div>
          <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }} className="px-4 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 font-body-sm text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container/20">
            <option value="">Tất cả vai trò</option>
            <option value="admin">Admin</option>
            <option value="teacher">Giảng viên</option>
            <option value="student">Sinh viên</option>
          </select>
          <select value={lockFilter} onChange={(e) => { setLockFilter(e.target.value); setPage(1); }} className="px-4 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 font-body-sm text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container/20">
            <option value="">Tất cả trạng thái</option>
            <option value="false">Đang hoạt động</option>
            <option value="true">Đã khóa</option>
          </select>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead className="bg-surface-container text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
              <tr>
                {columns.map(col => <th key={col.key} className="py-3.5 px-5 font-semibold">{col.label}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-on-surface">
              {users.map(user => (
                <tr key={user._id} className="hover:bg-surface-container-low/60 transition-colors">
                  <td className="py-4 px-5 font-label-md text-label-md font-medium text-primary">{user.userCode}</td>
                  <td className="py-4 px-5">{user.name}</td>
                  <td className="py-4 px-5 text-on-surface-variant">{user.email}</td>
                  <td className="py-4 px-5">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-caption text-caption font-semibold ${
                      user.role === 'admin' ? 'bg-tertiary-fixed text-on-tertiary-fixed' :
                      user.role === 'teacher' ? 'bg-secondary-fixed text-on-secondary-fixed' :
                      'bg-primary-fixed text-on-primary-fixed'
                    }`}>{user.role}</span>
                  </td>
                  <td className="py-4 px-5">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-caption text-caption font-semibold ${
                      user.isLocked ? 'bg-error-container text-on-error-container' : 'bg-emerald-container text-on-emerald-container'
                    }`}>
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: user.isLocked ? '#ba1a1a' : '#059669' }} />
                      {user.isLocked ? 'Đã khóa' : 'Hoạt động'}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => openEditModal(user)} aria-label="Sửa" className="p-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors" title="Sửa">
                        <span className="material-symbols-outlined text-[20px]">edit</span>
                      </button>
                      <button onClick={() => handleResetPassword(user._id)} aria-label="Đặt lại MK" className="p-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-secondary hover:text-on-secondary transition-colors" title="Đặt lại MK">
                        <span className="material-symbols-outlined text-[20px]">key</span>
                      </button>
                      <button onClick={() => handleToggleLock(user)} aria-label={user.isLocked ? 'Mở khóa' : 'Khóa'} className={`p-2 rounded-lg transition-colors ${user.isLocked ? 'bg-emerald-container/30 text-emerald hover:bg-emerald-container' : 'bg-error-container/30 text-error hover:bg-error-container'}`} title={user.isLocked ? 'Mở khóa' : 'Khóa'}>
                        <span className="material-symbols-outlined text-[20px]">{user.isLocked ? 'lock_open' : 'lock'}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-on-surface-variant">Không tìm thấy người dùng</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 bg-surface-container-low flex flex-col sm:flex-row items-center justify-between gap-3 text-on-surface-variant font-caption text-caption">
          <span>Trang {page} / {totalPages}</span>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 rounded border border-outline-variant/40 bg-surface-container-lowest text-on-surface-variant font-label-sm text-label-sm hover:bg-surface-container transition-colors disabled:opacity-40">Trước</button>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1 rounded border border-outline-variant/40 bg-surface-container-lowest text-on-surface font-label-sm text-label-sm hover:bg-surface-container transition-colors disabled:opacity-40">Sau</button>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4">
          <div role="dialog" aria-modal="true" className="bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 w-full max-w-md p-6">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-4">{editingUser ? 'Sửa người dùng' : 'Thêm người dùng mới'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Mã user *</label>
                  <input type="text" name="userCode" value={formData.userCode} onChange={e => setFormData({...formData, userCode: e.target.value})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" disabled={!!editingUser} />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Họ tên *</label>
                  <input type="text" name="name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Email *</label>
                  <input type="email" name="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" disabled={!!editingUser} />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">{editingUser ? 'Mật khẩu mới (để trống để giữ nguyên)' : 'Mật khẩu *'} </label>
                  <input type="password" name="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required={!editingUser} className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Vai trò *</label>
                  <select name="role" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20">
                    <option value="student">Sinh viên</option>
                    <option value="teacher">Giảng viên</option>
                    <option value="admin">Quản trị viên</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={closeModal} className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors">Hủy</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all disabled:opacity-50">{submitting ? 'Đang lưu...' : (editingUser ? 'Cập nhật' : 'Tạo')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resetUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4">
          <div role="dialog" aria-modal="true" className="bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 w-full max-w-sm p-6">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-4">Đặt lại mật khẩu</h2>
            <form onSubmit={submitResetPassword}>
              <div className="space-y-4">
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Mật khẩu mới *</label>
                  <input
                    type="password"
                    name="newPassword"
                    value={resetPasswordValue}
                    onChange={e => setResetPasswordValue(e.target.value)}
                    minLength={6}
                    required
                    className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setResetUserId(null)} className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors">Hủy</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all disabled:opacity-50">{submitting ? 'Đang lưu...' : 'Xác nhận'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}