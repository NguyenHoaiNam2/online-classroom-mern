import React, { useEffect, useState } from 'react';
import adminApi from '../../api/adminApi';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [formData, setFormData] = useState({ subjectCode: '', subjectName: '', credits: 3 });

  useEffect(() => {
    fetchSubjects();
  }, []);

  async function fetchSubjects() {
    setLoading(true);
    try {
      const res = await adminApi.getSubjects();
      setSubjects(res.data?.data || []);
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
      if (editingSubject) {
        await adminApi.updateSubject(editingSubject._id, formData);
      } else {
        await adminApi.createSubject(formData);
      }
      setShowModal(false);
      fetchSubjects();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Xóa môn học này? Chỉ xóa được khi chưa có lớp nào thuộc môn này.')) return;
    try {
      await adminApi.deleteSubject(id);
      fetchSubjects();
    } catch (err) {
      alert(err.message);
    }
  }

  function openCreateModal() {
    setEditingSubject(null);
    setFormData({ subjectCode: '', subjectName: '', credits: 3 });
    setShowModal(true);
  }

  function openEditModal(subject) {
    setEditingSubject(subject);
    setFormData({ subjectCode: subject.subjectCode, subjectName: subject.subjectName, credits: subject.credits });
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingSubject(null);
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">Danh mục Môn học</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Quản lý danh mục môn học chuẩn và số tín chỉ.</p>
        </div>
        <button onClick={openCreateModal} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md shadow-sm hover:opacity-90 active:scale-[0.98] transition-all">
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span>Thêm môn học</span>
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead className="bg-surface-container text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5 font-semibold">Mã môn</th>
                <th className="py-3.5 px-5 font-semibold">Tên môn học</th>
                <th className="py-3.5 px-5 font-semibold">Số tín chỉ</th>
                <th className="py-3.5 px-5 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-on-surface">
              {subjects.map(sub => (
                <tr key={sub._id} className="hover:bg-surface-container-low/60 transition-colors">
                  <td className="py-4 px-5 font-label-md text-label-md font-medium text-primary">{sub.subjectCode}</td>
                  <td className="py-4 px-5">{sub.subjectName}</td>
                  <td className="py-4 px-5 text-center">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm font-semibold">{sub.credits} TC</span>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => openEditModal(sub)} aria-label="Sửa" className="p-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors" title="Sửa">
                        <span className="material-symbols-outlined text-[20px]">edit</span>
                      </button>
                      <button onClick={() => handleDelete(sub._id)} aria-label="Xóa" className="p-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-error hover:text-on-error transition-colors" title="Xóa">
                        <span className="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {subjects.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-on-surface-variant">Chưa có môn học nào</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4">
          <div className="bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 w-full max-w-md p-6">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-4">{editingSubject ? 'Sửa môn học' : 'Thêm môn học mới'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Mã môn *</label>
                  <input type="text" value={formData.subjectCode} onChange={e => setFormData({...formData, subjectCode: e.target.value.toUpperCase()})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" disabled={!!editingSubject} />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Tên môn học *</label>
                  <input type="text" value={formData.subjectName} onChange={e => setFormData({...formData, subjectName: e.target.value})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Số tín chỉ *</label>
                  <input type="number" min="1" max="10" value={formData.credits} onChange={e => setFormData({...formData, credits: parseInt(e.target.value) || 3})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={closeModal} className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors">Hủy</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all disabled:opacity-50">{submitting ? 'Đang lưu...' : (editingSubject ? 'Cập nhật' : 'Tạo')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}