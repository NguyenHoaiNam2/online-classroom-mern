import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import enrollmentApi from '../../api/enrollmentApi';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatScheduleShort } from '../../utils/scheduleHelper';

export default function StudentCourses() {
  const [myCourses, setMyCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchCourses();
  }, []);

  async function fetchCourses() {
    setLoading(true);
    try {
      const res = await enrollmentApi.getMyCourses();
      setMyCourses(res.data?.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="font-headline-md text-headline-md text-on-surface">Lớp học của tôi</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Các lớp học phần đã ghi danh và tiến độ hoàn thành</p>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead className="bg-surface-container text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5 font-semibold">Mã lớp</th>
                <th className="py-3.5 px-5 font-semibold">Tên lớp / Môn học</th>
                <th className="py-3.5 px-5 font-semibold">Giảng viên</th>
                <th className="py-3.5 px-5 font-semibold">Lịch học</th>
                <th className="py-3.5 px-5 font-semibold">Tiến độ</th>
                <th className="py-3.5 px-5 font-semibold">Trạng thái</th>
                <th className="py-3.5 px-5 font-semibold">Điểm</th>
                <th className="py-3.5 px-5 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-on-surface">
              {myCourses.map((entry, idx) => {
                const course = entry.courseId || entry.course || entry;
                if (!course) return null;
                const progress = entry.progress || course.progress || 0;
                return (
                  <tr key={course._id || idx} className="hover:bg-surface-container-low/60 transition-colors">
                    <td className="py-4 px-5 font-label-md text-label-md font-medium text-primary">{course.courseCode}</td>
                    <td className="py-4 px-5">
                      <div className="flex flex-col">
                        <Link to={`/student/courses/${course._id}`} className="font-label-md text-label-md font-semibold text-on-surface hover:text-primary transition-colors">
                          {course.subjectId?.subjectName || course.title}
                        </Link>
                        <span className="font-caption text-caption text-on-surface-variant">{course.subjectId?.credits || 3} TC • {course.subjectId?.department || ''}</span>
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
                    <td className="py-4 px-5 text-on-surface-variant">
                      {formatScheduleShort(course.schedule)}
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2">
                        <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden flex-1 max-w-36">
                          <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: `${progress}%` }} />
                        </div>
                        <span className="font-label-sm text-label-sm font-bold text-primary">{progress}%</span>
                      </div>
                    </td>
                    <td className="py-4 px-5">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-caption text-caption font-semibold ${course.isActive ? 'bg-emerald-container text-on-emerald-container' : 'bg-surface-container-high text-on-surface-variant'}`}>
                        {course.isActive ? 'Đang học' : 'Đã kết thúc'}
                      </span>
                    </td>
                    <td className="py-4 px-5">
                      {entry.finalGrade !== undefined && entry.finalGrade !== null ? (
                        <span className={`font-label-md text-label-md font-bold ${entry.finalGrade >= 5 ? 'text-emerald' : 'text-error'}`}>{entry.finalGrade.toFixed(1)}</span>
                      ) : (
                        <span className="text-on-surface-variant">—</span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right">
                      <Link to={`/student/courses/${course._id}`} className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-sm text-label-sm hover:opacity-90 transition-all inline-flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px]">visibility</span>
                        <span>Vào học</span>
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {myCourses.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-on-surface-variant">
                    <div className="flex flex-col items-center gap-3">
                      <span className="material-symbols-outlined text-[48px] text-outline">school</span>
                      <h3 className="font-headline-sm text-headline-sm text-on-surface">Chưa đăng ký lớp học nào</h3>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">Hãy đăng ký lớp học phần cho học kỳ này.</p>
                      <Link to="/student/register-courses" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md shadow-sm mt-2">
                        <span className="material-symbols-outlined text-[20px]">app_registration</span>
                        <span>Đăng ký lớp học</span>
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