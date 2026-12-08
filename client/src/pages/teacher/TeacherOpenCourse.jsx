import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import courseApi from '../../api/courseApi';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function TeacherOpenCourse() {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    courseCode: '', subjectId: '', title: '', description: '',
    maxStudents: 54, schedule: { dayOfWeek: 5, session: 'Sáng', periods: 3, startTime: '07:30', endTime: '10:00', room: '' }, meetingUrl: ''
  });

  useEffect(() => {
    fetchSubjects();
  }, []);

  async function fetchSubjects() {
    try {
      const res = await courseApi.getSubjects();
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
    setError(null);
    try {
      await courseApi.create(formData);
      navigate('/teacher/courses');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Mở lớp học mới</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Điền thông tin lớp học phần để tạo mới.</p>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm p-6 sm:p-8">
        {error && (
          <div className="mb-6 p-4 bg-error-container text-on-error-container rounded-lg font-body-sm text-body-sm flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">error</span>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Mã lớp *</label>
              <input
                type="text"
                name="courseCode"
                value={formData.courseCode}
                onChange={e => setFormData({...formData, courseCode: e.target.value.toUpperCase()})}
                required
                className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                placeholder="VD: WEB-01"
              />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Môn học *</label>
              <select
                name="subjectId"
                value={formData.subjectId}
                onChange={e => setFormData({...formData, subjectId: e.target.value})}
                required
                className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              >
                <option value="">Chọn môn học</option>
                {subjects.map(s => (
                  <option key={s._id} value={s._id}>
                    {s.subjectCode} - {s.subjectName} ({s.credits}TC)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Tên lớp *</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={e => setFormData({...formData, title: e.target.value})}
              required
              className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              placeholder="VD: Phát triển ứng dụng Web (MERN Stack)"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Sĩ số tối đa *</label>
              <input
                type="number"
                name="maxStudents"
                min="1"
                max="200"
                value={formData.maxStudents}
                onChange={e => setFormData({...formData, maxStudents: parseInt(e.target.value) || 54})}
                required
                className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Link buổi học Online</label>
              <input
                type="url"
                name="meetingUrl"
                value={formData.meetingUrl}
                onChange={e => setFormData({...formData, meetingUrl: e.target.value})}
                className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                placeholder="https://meet.jit.si/..."
              />
            </div>
          </div>

          <div>
            <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Mô tả lớp học</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
              rows={3}
              className="w-full px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              placeholder="Mô tả ngắn gọn về nội dung, mục tiêu lớp học..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Thứ học *</label>
              <select
                name="dayOfWeek"
                value={formData.schedule.dayOfWeek}
                onChange={e => setFormData({...formData, schedule: {...formData.schedule, dayOfWeek: parseInt(e.target.value)}})}
                required
                className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              >
                <option value={2}>Thứ 2</option>
                <option value={3}>Thứ 3</option>
                <option value={4}>Thứ 4</option>
                <option value={5}>Thứ 5</option>
                <option value={6}>Thứ 6</option>
                <option value={7}>Thứ 7</option>
                <option value={8}>Chủ Nhật</option>
              </select>
            </div>
            <div>
              <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Buổi học *</label>
              <select
                name="session"
                value={formData.schedule.session}
                onChange={e => setFormData({...formData, schedule: {...formData.schedule, session: e.target.value}})}
                required
                className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              >
                <option value="Sáng">Sáng</option>
                <option value="Chiều">Chiều</option>
                <option value="Tối">Tối</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Số tiết *</label>
              <input
                type="number"
                name="periods"
                min="1"
                max="10"
                value={formData.schedule.periods}
                onChange={e => setFormData({...formData, schedule: {...formData.schedule, periods: parseInt(e.target.value) || 3}})}
                required
                className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Giờ bắt đầu (HH:MM) *</label>
              <input
                type="time"
                name="startTime"
                value={formData.schedule.startTime}
                onChange={e => setFormData({...formData, schedule: {...formData.schedule, startTime: e.target.value}})}
                required
                className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Giờ kết thúc (HH:MM) *</label>
              <input
                type="time"
                name="endTime"
                value={formData.schedule.endTime}
                onChange={e => setFormData({...formData, schedule: {...formData.schedule, endTime: e.target.value}})}
                required
                className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Phòng học *</label>
              <input
                type="text"
                name="room"
                value={formData.schedule.room}
                onChange={e => setFormData({...formData, schedule: {...formData.schedule, room: e.target.value}})}
                required
                className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                placeholder="VD: P.301, LAB-02, hoặc Online"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-outline-variant/30">
            <button
              type="button"
              onClick={() => navigate('/teacher/courses')}
              className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {submitting ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[20px]">sync</span>
                  <span>Đang tạo...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[20px]">add</span>
                  <span>Tạo lớp học</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}