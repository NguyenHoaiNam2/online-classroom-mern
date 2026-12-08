import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import adminApi from '../../api/adminApi';
import courseApi from '../../api/courseApi';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminCourses() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferFromId, setTransferFromId] = useState(null);
  const DEFAULT_SCHEDULE = { dayOfWeek: 3, session: 'Sáng', periods: 3, startTime: '07:30', endTime: '10:00', room: 'Phòng Online' };
  const [formData, setFormData] = useState({
    courseCode: '', subjectId: '', title: '', teacherId: '',
    maxStudents: 54, schedule: DEFAULT_SCHEDULE, meetingUrl: '', isActive: true
  });
  const [transferData, setTransferData] = useState({ targetCourseId: '', studentIds: [] });
  const [transferStudents, setTransferStudents] = useState([]);
  const [mergeCheck, setMergeCheck] = useState({ status: 'idle', message: '' });
  const [conflicts, setConflicts] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [coursesRes, teachersRes, subjectsRes] = await Promise.all([
        adminApi.getCourses({ search: searchParams.get('search') || '', isActive: '', underEnrolled: '' }),
        adminApi.getUsers({ role: 'teacher' }),
        adminApi.getSubjects()
      ]);
      setCourses(coursesRes.data?.data || []);
      setTeachers(teachersRes.data?.data || []);
      setSubjects(subjectsRes.data?.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const mergeFrom = searchParams.get('mergeFrom');
    if (mergeFrom) {
      setTransferFromId(mergeFrom);
      setMergeCheck({ status: 'idle', message: '' });
      setConflicts([]);
      setTransferData({ targetCourseId: '', studentIds: [] });
      setTransferStudents([]);
      setShowTransferModal(true);
      courseApi.getStudents(mergeFrom)
        .then((res) => {
          const rows = res.data?.data || [];
          const ids = rows.map(r => r.studentId?._id || r.student?._id || r._id).filter(Boolean);
          setTransferStudents(rows);
          setTransferData({ targetCourseId: '', studentIds: ids });
        })
        .catch(() => {});
      setSearchParams({});
    }
  }, [searchParams]);

  async function handleTargetCourseChange(targetId) {
    setTransferData(prev => ({ ...prev, targetCourseId: targetId }));
    setConflicts([]);
    if (!targetId || !transferFromId) {
      setMergeCheck({ status: 'idle', message: '' });
      return;
    }
    if (!transferData.studentIds.length) {
      setMergeCheck({ status: 'valid', message: 'Kiểm tra lịch học hợp lệ (lớp nguồn chưa có sinh viên)' });
      return;
    }
    setMergeCheck({ status: 'checking', message: 'Đang kiểm tra xung đột lịch học...' });
    try {
      const res = await adminApi.transferStudents(transferFromId, {
        targetCourseId: targetId,
        studentIds: transferData.studentIds,
        checkOnly: true
      });
      if (res.data?.data?.valid === false) {
        setMergeCheck({
          status: 'conflict',
          message: res.data?.message || 'Cảnh báo không thể gom lớp: Xung đột lịch học'
        });
      } else {
        setMergeCheck({
          status: 'valid',
          message: res.data?.message || 'Kiểm tra lịch học hợp lệ, sẵn sàng gom lớp'
        });
      }
    } catch (err) {
      setMergeCheck({
        status: 'conflict',
        message: `Cảnh báo không thể gom lớp: ${err.message || 'Xung đột lịch học'}`
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingCourse) {
        await adminApi.updateCourse(editingCourse._id, formData);
      } else {
        await adminApi.createCourse(formData);
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Xóa lớp học này? Sẽ xóa luôn các đăng ký, bài tập, bài nộp, tin nhắn và file vật lý.')) return;
    try {
      await adminApi.deleteCourse(id);
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleTransfer(e) {
    e.preventDefault();
    if (!transferData.targetCourseId) return alert('Chọn lớp đích');
    if (transferData.targetCourseId === transferFromId) return alert('Không thể gom vào chính lớp nguồn');
    setSubmitting(true);
    try {
      await adminApi.transferStudents(transferFromId, transferData);
      setShowTransferModal(false);
      fetchData();
    } catch (err) {
      const msg = err.message || 'Lỗi khi gom lớp';
      if (msg.includes('conflict') || msg.includes('trùng lịch')) {
        try {
          const res = await adminApi.transferStudents(transferFromId, { ...transferData, checkOnly: true });
          setConflicts(res.data?.data?.conflicts || []);
        } catch {}
      }
      alert(msg);
    } finally {
      setSubmitting(false);
    }
  }

  function openCreateModal() {
    setEditingCourse(null);
    setFormData({ courseCode: '', subjectId: '', title: '', teacherId: '', maxStudents: 54, schedule: DEFAULT_SCHEDULE, meetingUrl: '', isActive: true });
    setShowModal(true);
  }

  function openEditModal(course) {
    setEditingCourse(course);
    setFormData({
      courseCode: course.courseCode,
      subjectId: course.subjectId?._id || '',
      title: course.title,
      teacherId: course.teacherId?._id || '',
      maxStudents: course.maxStudents,
      schedule: (course.schedule && typeof course.schedule === 'object') ? { ...DEFAULT_SCHEDULE, ...course.schedule } : DEFAULT_SCHEDULE,
      meetingUrl: course.meetingUrl || '',
      isActive: course.isActive
    });
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingCourse(null);
  }

  function closeTransferModal() {
    setShowTransferModal(false);
    setTransferFromId(null);
    setMergeCheck({ status: 'idle', message: '' });
    setConflicts([]);
  }

  if (loading) return <LoadingSpinner />;

  const targetCourses = courses.filter(c => c._id !== transferFromId);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">Quản lý Khóa học</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Quản lý lớp học phần và tính năng gom lớp.</p>
        </div>
        <button onClick={openCreateModal} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md shadow-sm hover:opacity-90 active:scale-[0.98] transition-all">
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span>Mở lớp mới</span>
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm p-4 mb-6">
        <div className="relative max-w-md">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">search</span>
          <input
            type="text"
            defaultValue={searchParams.get('search') || ''}
            onKeyDown={e => e.key === 'Enter' && setSearchParams({ search: e.target.value })}
            placeholder="Tìm kiếm mã lớp, tên môn, giảng viên..."
            className="w-full h-11 pl-10 pr-4 bg-surface-container-lowest rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container/20 transition-all shadow-sm"
          />
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead className="bg-surface-container text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5 font-semibold">Mã lớp</th>
                <th className="py-3.5 px-5 font-semibold">Môn học</th>
                <th className="py-3.5 px-5 font-semibold">Giảng viên</th>
                <th className="py-3.5 px-5 font-semibold">Sĩ số</th>
                <th className="py-3.5 px-5 font-semibold">Trạng thái</th>
                <th className="py-3.5 px-5 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-on-surface">
              {courses.map(course => (
                <tr key={course._id} className="hover:bg-surface-container-low/60 transition-colors">
                  <td className="py-4 px-5 font-label-md text-label-md font-medium text-primary">{course.courseCode}</td>
                  <td className="py-4 px-5">
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md font-semibold text-on-surface">{course.subjectId?.subjectName || course.title}</span>
                      <span className="font-caption text-caption text-on-surface-variant">{course.subjectId?.credits || 3} TC</span>
                    </div>
                  </td>
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label-sm text-label-sm font-bold">
                        {(course.teacherId?.name || 'GV').split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase()}
                      </div>
                      <span>{course.teacherId?.name || 'Chưa phân công'}</span>
                    </div>
                  </td>
                  <td className="py-4 px-5">
                    <div className="w-36 flex flex-col gap-1">
                      <div className="flex justify-between font-caption text-caption">
                        <span className="font-medium text-on-surface">{course.enrollmentCount ?? course.enrolledCount ?? 0}/{course.maxStudents || 54}</span>
                        <span className={`font-semibold ${(course.enrollmentCount ?? course.enrolledCount ?? 0) >= (course.minStudents || 15) ? 'text-emerald' : 'text-error'}`}>
                          {Math.round(((course.enrollmentCount ?? course.enrolledCount ?? 0) / (course.maxStudents || 54)) * 100)}%
                        </span>
                      </div>
                      <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${(course.enrollmentCount ?? course.enrolledCount ?? 0) >= (course.minStudents || 15) ? 'bg-emerald' : 'bg-error'}`} style={{ width: `${Math.round(((course.enrollmentCount ?? course.enrolledCount ?? 0) / (course.maxStudents || 54)) * 100)}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-5">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-caption text-caption font-semibold ${course.isActive ? 'bg-emerald-container text-on-emerald-container' : 'bg-surface-container-high text-on-surface-variant'}`}>
                      {course.isActive ? 'Đang mở' : 'Đã đóng'}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button type="button" onClick={() => openEditModal(course)} aria-label="Sửa" title="Sửa" className="p-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors">
                        <span className="material-symbols-outlined text-[20px]">edit</span>
                      </button>
                      <button type="button" onClick={() => navigate(`/admin/courses?mergeFrom=${course._id}`)} aria-label="Gom lớp" title="Gom lớp" className="p-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary-container hover:text-primary transition-colors">
                        <span className="material-symbols-outlined text-[20px]">merge_type</span>
                      </button>
                      <button type="button" onClick={() => handleDelete(course._id)} aria-label="Xóa" title="Xóa" className="p-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-error hover:text-on-error transition-colors">
                        <span className="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {courses.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-on-surface-variant">Không tìm thấy lớp học</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4">
          <div role="dialog" aria-modal="true" className="bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-4">{editingCourse ? 'Sửa lớp học' : 'Mở lớp học mới'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Mã lớp *</label>
                  <input type="text" name="courseCode" value={formData.courseCode} onChange={e => setFormData({...formData, courseCode: e.target.value.toUpperCase()})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" disabled={!!editingCourse} placeholder="VD: WEB-01" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Môn học *</label>
                  <select name="subjectId" value={formData.subjectId} onChange={e => setFormData({...formData, subjectId: e.target.value})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20">
                    <option value="">Chọn môn học</option>
                    {subjects.map(s => <option key={s._id} value={s._id}>{s.subjectCode} - {s.subjectName} ({s.credits}TC)</option>)}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Tên lớp *</label>
                  <input type="text" name="title" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" placeholder="Tên lớp học phần" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Giảng viên *</label>
                  <select name="teacherId" value={formData.teacherId} onChange={e => setFormData({...formData, teacherId: e.target.value})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20">
                    <option value="">Chọn giảng viên</option>
                    {teachers.map(t => <option key={t._id} value={t._id}>{t.userCode} - {t.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Sĩ số tối đa *</label>
                  <input type="number" name="maxStudents" min="1" max="200" value={formData.maxStudents} onChange={e => setFormData({...formData, maxStudents: parseInt(e.target.value, 10) || 54})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Thứ *</label>
                  <select name="dayOfWeek" value={formData.schedule.dayOfWeek} onChange={e => setFormData({...formData, schedule: {...formData.schedule, dayOfWeek: Number(e.target.value)}})} className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface">
                    {[2,3,4,5,6,7,8].map(d => <option key={d} value={d}>{d === 8 ? 'Chủ nhật' : `Thứ ${d}`}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Buổi học *</label>
                  <select name="session" value={formData.schedule.session} onChange={e => setFormData({...formData, schedule: {...formData.schedule, session: e.target.value}})} className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface">
                    <option value="Sáng">Sáng</option>
                    <option value="Chiều">Chiều</option>
                    <option value="Tối">Tối</option>
                  </select>
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Giờ bắt đầu *</label>
                  <input type="text" name="startTime" value={formData.schedule.startTime} onChange={e => setFormData({...formData, schedule: {...formData.schedule, startTime: e.target.value}})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Giờ kết thúc *</label>
                  <input type="text" name="endTime" value={formData.schedule.endTime} onChange={e => setFormData({...formData, schedule: {...formData.schedule, endTime: e.target.value}})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Số tiết</label>
                  <input type="number" name="periods" min="1" max="10" value={formData.schedule.periods} onChange={e => setFormData({...formData, schedule: {...formData.schedule, periods: Number(e.target.value) || 3}})} className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Phòng học</label>
                  <input type="text" name="room" value={formData.schedule.room} onChange={e => setFormData({...formData, schedule: {...formData.schedule, room: e.target.value}})} className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface" />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Link meeting Online</label>
                  <input type="url" name="meetingUrl" value={formData.meetingUrl} onChange={e => setFormData({...formData, meetingUrl: e.target.value})} className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" placeholder="https://meet.google.com/..." />
                </div>
                <div className="md:col-span-2 flex items-center gap-2">
                  <input type="checkbox" id="isActive" checked={formData.isActive} onChange={e => setFormData({...formData, isActive: e.target.checked})} className="w-4 h-4 text-primary-container border-outline-variant rounded focus:ring-primary-container" />
                  <label htmlFor="isActive" className="font-body-sm text-body-sm text-on-surface">Kích hoạt lớp học</label>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={closeModal} className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors">Hủy</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all disabled:opacity-50">{submitting ? 'Đang lưu...' : (editingCourse ? 'Cập nhật' : 'Tạo')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showTransferModal && transferFromId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4">
          <div role="dialog" aria-modal="true" className="bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[24px]">merge_type</span>
              Gom lớp học (Chuyển sinh viên)
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">Lớp nguồn sẽ bị đóng sau khi chuyển. Sinh viên sẽ reset tiến độ học tập.</p>
            
            <form onSubmit={handleTransfer}>
              <div className="space-y-4 mb-4">
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Lớp đích *</label>
                  <select name="targetCourseId" value={transferData.targetCourseId} onChange={e => handleTargetCourseChange(e.target.value)} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20">
                    <option value="">Chọn lớp đích (cùng môn, còn chỗ)</option>
                    {targetCourses.map(c => <option key={c._id} value={c._id}>{c.courseCode} - {c.subjectId?.subjectName || c.title} ({c.enrollmentCount ?? c.enrolledCount ?? 0}/{c.maxStudents || 54})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Sinh viên sẽ chuyển ({transferData.studentIds?.length || 0} SV)</label>
                  <div className="bg-surface-container-low rounded-lg p-3 max-h-40 overflow-y-auto text-sm text-on-surface-variant">
                    {transferStudents.length > 0
                      ? transferStudents.map((item, idx) => {
                          const s = item.studentId || item.student || item;
                          return <div key={s._id || idx}>{s.userCode || ''} - {s.name || s._id}</div>;
                        })
                      : (transferData.studentIds?.length ? transferData.studentIds.join(', ') : 'Không có sinh viên')}
                  </div>
                </div>
                {mergeCheck.status === 'checking' && (
                  <div className="bg-surface-container-low rounded-lg p-3 text-sm text-on-surface-variant">{mergeCheck.message}</div>
                )}
                {mergeCheck.status === 'valid' && (
                  <div className="bg-emerald-container/40 border border-emerald/30 rounded-lg p-3 text-sm text-emerald font-medium flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">check_circle</span>
                    <span>{mergeCheck.message}</span>
                  </div>
                )}
                {mergeCheck.status === 'conflict' && (
                  <div className="bg-error-container/50 border border-error/30 rounded-lg p-3 text-sm text-error font-medium flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">warning</span>
                    <span>{mergeCheck.message}</span>
                  </div>
                )}
                {conflicts.length > 0 && (
                  <div className="bg-error-container/50 border border-error/30 rounded-lg p-3">
                    <div className="font-label-sm text-label-sm font-semibold text-error mb-2 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[18px]">warning</span>
                      Phát hiện xung đột lịch học:
                    </div>
                    <ul className="list-disc list-inside text-sm text-error space-y-1">
                      {conflicts.map((c, i) => <li key={i}>{c.studentName} (MSSV: {c.studentCode}) - Trùng lịch với lớp đích</li>)}
                    </ul>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={closeTransferModal} className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors">Hủy</button>
                <button type="submit" disabled={submitting || !transferData.targetCourseId || mergeCheck.status !== 'valid'} className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all disabled:opacity-50">{submitting ? 'Đang gom...' : 'Xác nhận gom lớp'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}