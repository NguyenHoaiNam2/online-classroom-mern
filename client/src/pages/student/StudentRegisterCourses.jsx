import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import courseApi from '../../api/courseApi';
import enrollmentApi from '../../api/enrollmentApi';
import LoadingSpinner from '../../components/LoadingSpinner';
import { parseSchedule } from '../../utils/scheduleHelper';

export default function StudentRegisterCourses() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [myCourses, setMyCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState(null);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all, available, registered, no-conflict

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [coursesRes, myCoursesRes] = await Promise.all([
        courseApi.getCourses(),
        enrollmentApi.getMyCourses()
      ]);
      setCourses(coursesRes.data?.data || []);
      const enrolled = myCoursesRes.data?.data || [];
      setMyCourses(enrolled);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function isEnrolled(courseId) {
    return myCourses.some(e => (e.courseId?._id || e.course?._id || e._id) === courseId);
  }

  function hasScheduleConflict(course) {
    const newSched = parseSchedule(course.schedule);
    if (!newSched) return false;
    return myCourses.some(entry => {
      const c = entry.courseId || entry.course || entry;
      const existing = parseSchedule(c?.schedule);
      return existing?.some(es => newSched.some(ns => Number(es.dayOfWeek) === Number(ns.dayOfWeek) && es.session === ns.session));
    });
  }

  function getCourseStatus(course) {
    if (isEnrolled(course._id)) return 'registered';
    if (course.enrolledCount >= course.maxStudents) return 'full';
    if (hasScheduleConflict(course)) return 'conflict';
    return 'available';
  }

  async function handleEnroll(courseId) {
    if (enrollingId) return;
    setEnrollingId(courseId);
    try {
      await enrollmentApi.enroll(courseId);
      fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setEnrollingId(null);
    }
  }

  function getCreditsTotal() {
    return myCourses.reduce((sum, entry) => {
      const c = entry.courseId || entry.course || entry;
      return sum + (c?.subjectId?.credits || 0);
    }, 0);
  }

  const filteredCourses = courses.filter(course => {
    const status = getCourseStatus(course);
    if (filter === 'all') return true;
    if (filter === 'available') return status === 'available';
    if (filter === 'registered') return status === 'registered';
    if (filter === 'no-conflict') return status !== 'conflict';
    return true;
  });

  if (loading) return <LoadingSpinner />;

  const totalCredits = getCreditsTotal();
  const minCredits = 14, maxCredits = 24;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-caption text-caption uppercase tracking-wider text-primary font-bold">Cổng Đăng Ký Trực Tuyến</span>
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary-container" />
            <span className="font-caption text-caption text-on-surface-variant">Niên khóa 2022 - 2026</span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Đăng ký lớp học</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
            Học kỳ II (2025 - 2026) • Đợt đăng ký chính thức mở đến <strong className="text-on-surface font-semibold">24:00 ngày 28/02/2026</strong>
          </p>
        </div>
        <div className="relative w-full lg:w-80 shadow-sm rounded-lg bg-surface-container-lowest">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-[20px] pointer-events-none">search</span>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Tìm môn học, mã lớp, giảng viên..."
            className="w-full h-11 bg-surface-container-lowest rounded-lg pl-10 pr-4 font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container/20 transition-all shadow-sm"
          />
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 mb-6">
        <button onClick={() => setFilter('all')} className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-label-md text-label-md font-medium shadow-sm transition-transform active:scale-95 ${filter === 'all' ? 'bg-primary-container text-on-primary' : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'}`}>
          <span className="material-symbols-outlined text-[16px]">account_tree</span>
          <span>Tất cả</span>
        </button>
        <button onClick={() => setFilter('available')} className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-label-md text-label-md font-medium shadow-sm ${filter === 'available' ? 'bg-emerald-container text-on-emerald-container' : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'}`}>
          <span className="material-symbols-outlined text-[16px] text-emerald">check_circle</span>
          <span>Còn chỗ</span>
        </button>
        <button onClick={() => setFilter('registered')} className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-label-md text-label-md font-medium shadow-sm ${filter === 'registered' ? 'bg-primary-container text-on-primary' : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'}`}>
          <span className="material-symbols-outlined text-[16px] text-primary">bookmark</span>
          <span>Đã đăng ký ({myCourses.length})</span>
        </button>
        <button onClick={() => setFilter('no-conflict')} className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-label-md text-label-md font-medium shadow-sm ${filter === 'no-conflict' ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'}`}>
          <span className="material-symbols-outlined text-[16px] text-secondary">event_available</span>
          <span>Lịch không trùng</span>
        </button>
      </div>

      {/* Notice Banner */}
      {error && (
        <div role="alert" className="mb-6 rounded-xl bg-error-container/70 border border-error/40 px-4 py-3 text-error flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-body-sm font-medium">
            <span className="material-symbols-outlined text-[20px]">error</span>
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} className="text-error hover:opacity-75 text-sm font-semibold">Đóng</button>
        </div>
      )}
      <div className="mb-6 rounded-xl bg-surface-container-lowest p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start md:items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary-container shrink-0">
            <span className="material-symbols-outlined text-[24px]">info</span>
          </div>
          <div>
            <p className="font-body-md text-body-md font-semibold text-on-surface">Quy chế số lượng tín chỉ đào tạo</p>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Lưu ý: Sinh viên cần hoàn tất đăng ký tối thiểu <span className="font-medium text-on-surface">{minCredits} tín chỉ</span> và tối đa <span className="font-medium text-on-surface">{maxCredits} tín chỉ</span> theo quy chế đào tạo. Hiện tại: <span className="font-semibold text-primary">{totalCredits} / {maxCredits} TC</span>.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0 bg-surface-container-low px-4 py-2 rounded-lg">
          <div className="flex flex-col text-right">
            <span className="font-caption text-caption text-on-surface-variant uppercase font-semibold">Tín chỉ hiện tại</span>
            <span className="font-label-md text-label-md font-bold text-primary">{totalCredits} / {maxCredits} TC</span>
          </div>
          <div className="w-24 h-2.5 bg-surface-container rounded-full overflow-hidden">
            <div className="bg-primary-container h-full rounded-full transition-all" style={{ width: `${Math.min(100, (totalCredits / maxCredits) * 100)}%` }} />
          </div>
        </div>
      </div>

      {/* Accordion List - Grouped by Subject */}
      <div className="flex flex-col gap-4 mb-8">
        {/* Group courses by subject */}
        {(() => {
          const grouped = {};
          filteredCourses.forEach(course => {
            const subjectName = course.subjectId?.subjectName || course.title;
            if (!grouped[subjectName]) grouped[subjectName] = [];
            grouped[subjectName].push(course);
          });
          return Object.entries(grouped).map(([subjectName, subjectCourses], groupIdx) => (
            <div key={groupIdx} className="flex flex-col">
              <div className="bg-surface-container-lowest rounded-t-xl p-5 flex items-center justify-between shadow-sm cursor-pointer hover:bg-surface-bright transition-colors select-none">
                <div className="flex items-center gap-4 flex-wrap">
                  <div className="w-11 h-11 rounded-lg bg-primary-fixed flex items-center justify-center text-primary shrink-0 shadow-sm">
                    <span className="material-symbols-outlined text-[24px]">menu_book</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                        Môn: {subjectName} • {subjectCourses[0]?.subjectId?.credits || 3} Tín chỉ
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-caption text-caption uppercase font-semibold">
                        Bắt buộc ngành
                      </span>
                    </div>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                      Khoa CNTT • Mã môn: {subjectCourses[0]?.subjectId?.subjectCode || 'INT3306'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-label-md text-label-md font-semibold text-secondary bg-surface-container-low px-3 py-1 rounded-full">
                    {subjectCourses.length} lớp học phần
                  </span>
                </div>
              </div>
              <div className="bg-surface-container-lowest rounded-b-xl shadow-sm overflow-hidden mb-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low text-on-surface-variant font-label-md text-label-md">
                        <th className="py-3.5 px-5 font-semibold">Mã lớp</th>
                        <th className="py-3.5 px-5 font-semibold">Giảng viên</th>
                        <th className="py-3.5 px-5 font-semibold">Lịch học (Thứ • Buổi)</th>
                        <th className="py-3.5 px-5 font-semibold">Số tiết & Giờ học</th>
                        <th className="py-3.5 px-5 font-semibold">Sĩ số</th>
                        <th className="py-3.5 px-5 font-semibold text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container-low font-body-sm text-body-sm text-on-surface">
                      {subjectCourses.map(course => {
                        const status = getCourseStatus(course);
                        return (
                          <tr key={course._id} className={`hover:bg-surface-container-low/60 transition-colors ${status === 'full' ? 'bg-surface-bright/40' : ''}`}>
                            <td className="py-4 px-5 align-middle">
                              <div className="flex items-center gap-2">
                                <span className="font-headline-sm text-headline-sm font-bold text-on-surface">{course.courseCode}</span>
                                {status === 'registered' && (
                                  <span className="px-2 py-0.5 rounded-full bg-surface-container-highest text-primary font-caption text-caption font-semibold">
                                    Lớp đang học
                                  </span>
                                )}
                                {status === 'available' && (
                                  <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant font-caption text-caption font-semibold">
                                    Đang mở
                                  </span>
                                )}
                                {status === 'full' && (
                                  <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-caption text-caption font-semibold">
                                    Đã đủ
                                  </span>
                                )}
                                {status === 'conflict' && (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-container text-on-amber-container font-caption text-caption font-semibold">
                                    Trùng lịch
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-5 align-middle">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm flex items-center justify-center font-bold">
                                  {(course.teacherId?.name || 'GV').split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase()}
                                </div>
                                <div>
                                  <div className="font-label-md text-label-md font-medium text-on-surface">{course.teacherId?.name || 'Chưa phân công'}</div>
                                  <div className="font-caption text-caption text-on-surface-variant">{course.teacherId?.department || ''}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-5 align-middle font-medium text-on-surface">
                              {parseSchedule(course.schedule)
                                ? parseSchedule(course.schedule).map((s, idx) => (
                                    <div key={idx} className="flex items-center gap-1.5">
                                      <span className="material-symbols-outlined text-outline text-[18px]">calendar_today</span>
                                      <span>Thứ {s.dayOfWeek} • {s.session}</span>
                                    </div>
                                  ))
                                : <span className="text-outline">Chưa có lịch</span>}
                            </td>
                            <td className="py-4 px-5 align-middle text-on-surface-variant">
                              {parseSchedule(course.schedule)
                                ? parseSchedule(course.schedule).map((s, idx) => (
                                    <div key={idx} className="flex items-center gap-1.5">
                                      <span className="material-symbols-outlined text-outline text-[18px]">schedule</span>
                                      <span>{s.room}</span>
                                    </div>
                                  ))
                                : <span className="text-outline">—</span>}
                            </td>
                            <td className="py-4 px-5 align-middle">
                              <div className="w-36 flex flex-col gap-1">
                                <div className="flex justify-between font-caption text-caption">
                                  <span className="font-medium text-on-surface">{course.enrolledCount || 0}/{course.maxStudents || 54} SV</span>
                                  <span className={`font-semibold ${status === 'available' ? 'text-secondary' : status === 'full' ? 'text-error' : 'text-primary'}`}>
                                    {status === 'available' ? `Còn ${(course.maxStudents || 54) - (course.enrolledCount || 0)} chỗ` : status === 'full' ? '100%' : status === 'registered' ? 'Đã đăng ký' : 'Trùng lịch'}
                                  </span>
                                </div>
                                <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
                                  <div className={`h-full rounded-full ${status === 'available' ? 'bg-secondary-container' : status === 'full' ? 'bg-error' : 'bg-primary-container'}`} style={{ width: `${Math.round(((course.enrolledCount || 0) / (course.maxStudents || 54)) * 100)}%` }} />
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-5 align-middle text-right">
                              {status === 'registered' ? (
                                <Link to={`/student/courses/${course._id}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface-container-low text-primary hover:bg-surface-container font-label-md text-label-md font-semibold transition-colors">
                                  <span>Vào học</span>
                                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                                </Link>
                              ) : status === 'available' || status === 'conflict' ? (
                                <button onClick={() => handleEnroll(course._id)} disabled={enrollingId === course._id} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-label-md text-label-md font-semibold shadow-sm transition-all active:scale-95 disabled:opacity-50">
                                  <span className="material-symbols-outlined text-[16px]">add_circle</span>
                                  <span>{enrollingId === course._id ? 'Đang đăng ký...' : 'Đăng ký'}</span>
                                </button>
                              ) : (
                                <button disabled className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface-container-high text-outline font-label-md text-label-md font-semibold cursor-not-allowed opacity-70">
                                  <span className="material-symbols-outlined text-[16px]">block</span>
                                  <span>Đã đầy</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ));
        })()}
      </div>

      {/* Bottom Summary */}
      <div className="sticky bottom-4 z-20 w-full mt-auto">
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-xl border-l-4 border-primary-container flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center text-primary shrink-0">
              <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
            </div>
            <div className="flex flex-col">
              <span className="font-caption text-caption text-on-surface-variant uppercase font-semibold tracking-wider">Tình trạng đăng ký học kỳ</span>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-body-md text-body-md font-semibold text-on-surface">Tổng tín chỉ đã chọn: <strong className="text-primary font-bold">{totalCredits} tín chỉ</strong></span>
                <span className="text-outline">•</span>
                <span className="font-body-md text-body-md font-semibold text-on-surface">Còn: <strong className="text-secondary font-bold">{Math.max(0, minCredits - totalCredits)} TC</strong> để đạt tối thiểu</span>
                <span className="px-2 py-0.5 rounded bg-surface-container font-caption text-caption text-on-surface-variant">Đã đăng ký {myCourses.length} môn</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto justify-end">
            <button className="px-4 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface font-label-md text-label-md font-medium transition-colors">In phiếu đăng ký</button>
            <Link to="/student/courses" className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-md transition-all active:scale-95">
              <span className="material-symbols-outlined text-[18px]">list_alt</span>
              <span>Xem lớp học của tôi</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}