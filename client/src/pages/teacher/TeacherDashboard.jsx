import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import courseApi from '../../api/courseApi';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatScheduleShort, formatScheduleRooms } from '../../utils/scheduleHelper';

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [pendingGrading, setPendingGrading] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function fetchData() {
      try {
        const coursesRes = await courseApi.getMyTeaching();
        if (active) {
          setCourses(coursesRes.data?.data || []);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchData();
    return () => { active = false; };
  }, []);

  if (loading) return <LoadingSpinner />;

  const totalStudents = courses.reduce((sum, c) => sum + (c.enrolledCount || 0), 0);
  const avgAttendance = courses.length ? Math.round(courses.reduce((sum, c) => sum + (c.attendanceRate || 96.4), 0) / courses.length * 10) / 10 : 0;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-high/60 text-primary font-caption text-caption uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            Học kỳ II (2025 - 2026)
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Tổng quan Giảng viên</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Chào mừng trở lại cổng quản trị giảng dạy.
          </p>
        </div>
        <Link to="/teacher/open-course" className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md shadow-sm hover:opacity-90 active:scale-[0.98] transition-all">
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span>Mở lớp học mới</span>
        </Link>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="relative overflow-hidden bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col justify-between group hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Khối lượng phụ trách</span>
              <div className="flex items-baseline gap-2">
                <span className="font-headline-xl text-headline-xl text-on-surface">{courses.length}</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant font-medium">Lớp đang dạy</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-primary-container/10 flex items-center justify-center text-primary-container">
              <span className="material-symbols-outlined text-[26px]">co_present</span>
            </div>
          </div>
          <div className="mt-4 pt-3 flex items-center justify-between text-on-surface-variant">
            <div className="flex items-center gap-1.5 font-caption text-caption">
              <span className="material-symbols-outlined text-primary text-[16px]">info</span>
              <span>Tổng {totalStudents} sinh viên</span>
            </div>
            <span className="font-caption text-caption px-2 py-0.5 rounded-full bg-surface-container-low text-primary font-semibold">{courses.reduce((s, c) => s + (c.subjectId?.credits || 3), 0)} tín chỉ</span>
          </div>
        </div>

        <div className="relative overflow-hidden bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col justify-between group hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Yêu cầu đánh giá</span>
              <div className="flex items-baseline gap-2">
                <span className="font-headline-xl text-headline-xl text-error">{pendingGrading.length}</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant font-medium">Bài chờ chấm</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-error-container/40 flex items-center justify-center text-error">
              <span className="material-symbols-outlined text-[26px]">grading</span>
            </div>
          </div>
          <div className="mt-4 pt-3 flex items-center justify-between text-on-surface-variant">
            <div className="flex items-center gap-1.5 font-caption text-caption text-error font-medium">
              <span className="material-symbols-outlined text-[16px]">schedule</span>
              <span>Hạn nộp đợt 1: còn 48h</span>
            </div>
            <span className="font-caption text-caption px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-semibold">Khẩn trương</span>
          </div>
        </div>

        <div className="relative overflow-hidden bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col justify-between group hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Thống kê học viên</span>
              <div className="flex items-baseline gap-2">
                <span className="font-headline-xl text-headline-xl text-on-surface">{totalStudents}</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant font-medium">Tổng sinh viên</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-secondary-fixed flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[26px]">groups</span>
            </div>
          </div>
          <div className="mt-4 pt-3 flex items-center justify-between text-on-surface-variant">
            <div className="flex items-center gap-1.5 font-caption text-caption text-on-surface-variant">
              <span className="material-symbols-outlined text-secondary text-[16px]">verified</span>
              <span>Tỷ lệ chuyên cần: <span className="font-bold text-on-surface">{avgAttendance}%</span></span>
            </div>
            <span className="font-caption text-caption px-2 py-0.5 rounded-full bg-surface-container-low text-secondary font-semibold">Tích cực</span>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="font-headline-md text-headline-md text-on-surface tracking-tight">Lớp học của tôi</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm font-semibold">{courses.length} lớp học phần</span>
          </div>
          <Link to="/teacher/courses" className="inline-flex items-center gap-1 text-primary-container font-label-md text-label-md hover:underline group">
            <span>Xem tất cả lớp học</span>
            <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">arrow_forward</span>
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {courses.map(course => (
            <article key={course._id} className="bg-surface-container-lowest rounded-xl overflow-hidden shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div>
                <div className="relative h-28 bg-primary-container p-4 flex flex-col justify-between text-on-primary">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded bg-on-primary/20 backdrop-blur-sm font-label-sm text-label-sm font-bold tracking-wider">{course.courseCode}</span>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container-lowest/90 text-primary-container font-caption text-caption font-semibold">
                      <span className="w-2 h-2 rounded-full bg-primary-container animate-pulse" />
                      <span>Đang diễn ra</span>
                    </div>
                  </div>
                  <span className="font-caption text-caption opacity-90 uppercase tracking-wide">{course.subjectId?.department || 'Khoa CNTT'}</span>
                </div>
                <div className="p-6 space-y-4">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface line-clamp-1">{course.subjectId?.subjectName || course.title}</h3>
                  <div className="space-y-2 text-on-surface-variant font-body-sm text-body-sm">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-primary">person_outline</span>
                      <span>Sĩ số: <strong className="text-on-surface">{course.enrolledCount || 0}/{course.maxStudents || 54}</strong> SV</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-primary">calendar_today</span>
                      <span>Lịch: {formatScheduleShort(course.schedule)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-primary">pin_drop</span>
                      <span>Phòng: {formatScheduleRooms(course.schedule)}</span>
                    </div>
                  </div>
                  <div className="pt-2">
                    <div className="flex justify-between font-caption text-caption text-on-surface-variant mb-1">
                      <span>Tiến độ chương trình</span>
                      <span className="font-semibold text-on-surface">{course.progress || 0}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
                      <div className="h-full bg-primary-container rounded-full" style={{ width: `${course.progress || 0}%` }} />
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-6 pt-0">
                <Link to={`/teacher/courses/${course._id}`} className="w-full py-2.5 px-4 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all">
                  <span className="material-symbols-outlined text-[20px]">video_call</span>
                  <span>Vào lớp học</span>
                </Link>
              </div>
            </article>
          ))}
          {courses.length === 0 && (
            <div className="col-span-3 bg-surface-container-lowest rounded-xl p-12 text-center">
              <span className="material-symbols-outlined text-[48px] text-outline mb-4 block">school</span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">Chưa có lớp học nào</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">Bạn chưa được phân công giảng dạy lớp học phần nào.</p>
              <Link to="/teacher/open-course" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md shadow-sm">
                <span className="material-symbols-outlined text-[20px]">add</span>
                <span>Mở lớp học mới</span>
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm space-y-4 mt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant/30">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-error-container/30 text-error flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">assignment_turned_in</span>
            </div>
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Bài nộp chờ chấm gần đây</h2>
              <p className="font-caption text-caption text-on-surface-variant">Cần xử lý trước thời hạn đóng sổ điểm đợt 1</p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="px-3 py-1 rounded-full bg-error-container text-on-error-container font-label-sm text-label-sm font-semibold">{pendingGrading.length} bài cần duyệt</span>
            <Link to="/teacher/assignments/grading" className="text-primary-container font-label-sm text-label-sm hover:underline font-semibold ml-2">Xem sổ điểm</Link>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider border-b border-outline-variant/20 bg-surface-container-low/40">
                <th className="py-3 px-4 font-semibold">Sinh viên</th>
                <th className="py-3 px-4 font-semibold">Bài tập / Lớp</th>
                <th className="py-3 px-4 font-semibold">Thời điểm nộp</th>
                <th className="py-3 px-4 font-semibold">Trạng thái</th>
                <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-on-surface font-body-sm text-body-sm">
              {pendingGrading.slice(0, 5).map((sub, idx) => (
                <tr key={sub._id || idx} className="hover:bg-surface-container-low/30 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary-container/10 text-primary-container font-semibold flex items-center justify-center text-xs">
                        {(sub.studentId?.name || 'SV')[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-on-surface">{sub.studentId?.name || 'Sinh viên'}</p>
                        <span className="font-caption text-caption text-on-surface-variant">MSSV: {sub.studentId?.userCode || 'N/A'}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-on-surface">{sub.assignmentId?.title || 'Bài tập'}</p>
                    <span className="inline-block mt-0.5 px-2 py-0.2 rounded bg-primary-fixed/50 text-on-primary-fixed font-caption text-caption">Lớp {sub.assignmentId?.courseId?.courseCode || 'N/A'}</span>
                  </td>
                  <td className="py-3.5 px-4 text-on-surface-variant">
                    {sub.createdAt ? new Date(sub.createdAt).toLocaleString('vi-VN') : 'N/A'}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-secondary font-label-sm text-label-sm font-semibold">
                      <span className="material-symbols-outlined text-[14px]">check_circle</span>
                      <span>Đúng hạn</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Link to={`/teacher/assignments/${sub.assignmentId?._id || sub.assignmentId}/grading`} className="px-4 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-sm text-label-sm hover:opacity-90 transition-all inline-flex items-center gap-1.5 shadow-sm">
                      <span className="material-symbols-outlined text-[16px]">edit_note</span>
                      <span>Chấm ngay</span>
                    </Link>
                  </td>
                </tr>
              ))}
              {pendingGrading.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-on-surface-variant">Không có bài nộp chờ chấm</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between pt-2">
          <span className="font-caption text-caption text-on-surface-variant">Hiển thị 5 trên tổng số {pendingGrading.length} bài nộp cần đánh giá</span>
        </div>
      </section>
    </div>
  );
}