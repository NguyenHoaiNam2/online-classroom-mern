import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import courseApi from '../../api/courseApi';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatScheduleShort } from '../../utils/scheduleHelper';

export default function TeacherCourses() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchCourses();
  }, []);

  async function fetchCourses() {
    setLoading(true);
    try {
      const res = await courseApi.getMyTeaching();
      setCourses(res.data?.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Xóa lớp học này? Chỉ có thể xóa khi sĩ số = 0.')) return;
    setDeletingId(id);
    try {
      await courseApi.delete(id);
      fetchCourses();
    } catch (err) {
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">Lớp học của tôi</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Danh sách lớp giảng dạy và quản lý nhanh.</p>
        </div>
        <Link to="/teacher/open-course" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md shadow-sm hover:opacity-90 active:scale-[0.98] transition-all">
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span>Mở lớp mới</span>
        </Link>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead className="bg-surface-container text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5 font-semibold">Mã lớp</th>
                <th className="py-3.5 px-5 font-semibold">Tên lớp / Môn học</th>
                <th className="py-3.5 px-5 font-semibold">Lịch học</th>
                <th className="py-3.5 px-5 font-semibold">Sĩ số</th>
                <th className="py-3.5 px-5 font-semibold">Tiến độ</th>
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
                      <span className="font-label-md text-label-md font-semibold text-on-surface">{course.title}</span>
                      <span className="font-caption text-caption text-on-surface-variant">{course.subjectId?.subjectName || ''} ({course.subjectId?.credits || 3}TC)</span>
                    </div>
                  </td>
                  <td className="py-4 px-5 text-on-surface-variant">
                    {formatScheduleShort(course.schedule)}
                  </td>
                  <td className="py-4 px-5">
                    <div className="w-36 flex flex-col gap-1">
                      <div className="flex justify-between font-caption text-caption">
                        <span className="font-medium text-on-surface">{course.enrolledCount || 0}/{course.maxStudents || 54}</span>
                        <span className="text-primary font-semibold">{Math.round(((course.enrolledCount || 0) / (course.maxStudents || 54)) * 100)}%</span>
                      </div>
                      <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
                        <div className="bg-primary-container h-full rounded-full" style={{ width: `${Math.round(((course.enrolledCount || 0) / (course.maxStudents || 54)) * 100)}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-2">
                      <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden flex-1">
                        <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: `${course.progress || 0}%` }} />
                      </div>
                      <span className="font-label-sm text-label-sm font-bold text-primary">{course.progress || 0}%</span>
                    </div>
                  </td>
                  <td className="py-4 px-5">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-caption text-caption font-semibold ${course.isActive ? 'bg-emerald-container text-on-emerald-container' : 'bg-surface-container-high text-on-surface-variant'}`}>
                      {course.isActive ? 'Đang mở' : 'Đã đóng'}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link to={`/teacher/courses/${course._id}`} className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-sm text-label-sm hover:opacity-90 transition-all inline-flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px]">visibility</span>
                        <span>Quản lý</span>
                      </Link>
                      <Link to={`/teacher/courses/${course._id}/edit`} className="p-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors" title="Sửa thông tin">
                        <span className="material-symbols-outlined text-[20px]">edit</span>
                      </Link>
                      <button
                        onClick={() => handleDelete(course._id)}
                        disabled={deletingId === course._id || (course.enrolledCount || 0) > 0}
                        className={`p-2 rounded-lg transition-colors ${(course.enrolledCount || 0) > 0 ? 'bg-surface-container-high text-outline cursor-not-allowed opacity-70' : 'bg-surface-container hover:bg-surface-container-high text-error hover:text-on-error'}`}
                        title={(course.enrolledCount || 0) > 0 ? 'Không thể xóa khi đã có sinh viên' : 'Xóa lớp'}
                      >
                        <span className="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {courses.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-on-surface-variant">
                    <div className="flex flex-col items-center gap-3">
                      <span className="material-symbols-outlined text-[48px] text-outline">school</span>
                      <h3 className="font-headline-sm text-headline-sm text-on-surface">Chưa có lớp học nào</h3>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">Bạn chưa được phân công giảng dạy lớp học phần nào.</p>
                      <Link to="/teacher/open-course" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md shadow-sm mt-2">
                        <span className="material-symbols-outlined text-[20px]">add</span>
                        <span>Mở lớp học mới</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}