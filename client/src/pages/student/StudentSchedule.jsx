import React, { useEffect, useState } from 'react';
import enrollmentApi from '../../api/enrollmentApi';
import LoadingSpinner from '../../components/LoadingSpinner';
import { parseSchedule } from '../../utils/scheduleHelper';

export default function StudentSchedule() {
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

  const days = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];
  const sessions = [
    { key: 'Sáng', label: 'Buổi Sáng (07:30-11:30)' },
    { key: 'Chiều', label: 'Buổi Chiều (13:00-17:00)' },
    { key: 'Tối', label: 'Buổi Tối (17:30-21:00)' }
  ];

  function getCourseAt(dayIndex, sessionKey) {
    return myCourses.find(entry => {
      const course = entry.courseId || entry.course || entry;
      const sched = parseSchedule(course?.schedule);
      return sched?.some(s => Number(s.dayOfWeek) === dayIndex + 2 && s.session === sessionKey);
    });
  }

  function getRoom(entry, dayIndex, sessionKey) {
    const course = entry.courseId || entry.course || entry;
    const sched = parseSchedule(course?.schedule);
    const s = sched?.find(s => Number(s.dayOfWeek) === dayIndex + 2 && s.session === sessionKey);
    return s?.room || '';
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="font-headline-md text-headline-md text-on-surface">Thời khóa biểu tuần</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Lịch học hàng tuần của các lớp đã đăng ký</p>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-x-auto mb-8">
        <table className="w-full min-w-[1000px] text-left font-body-sm text-body-sm">
          <thead className="bg-surface-container text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
            <tr>
              <th className="py-3.5 px-4 font-semibold sticky left-0 z-10 bg-surface-container">Buổi / Thứ</th>
              {days.map((day, dIdx) => (
                <th key={dIdx} className="py-3.5 px-4 font-semibold text-center">{day}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/20 text-on-surface">
            {sessions.map((session, sIdx) => (
              <tr key={session.key}>
                <td className="py-3 px-4 font-medium text-on-surface-variant sticky left-0 z-10 bg-surface-container-lowest border-r border-outline-variant/20">
                  {session.label}
                </td>
                {days.map((_, dIdx) => {
                  const entry = getCourseAt(dIdx, session.key);
                  return (
                    <td key={dIdx} className="py-3 px-4 relative h-24">
                      {entry ? (
                        <div className="bg-primary-container/10 border border-primary-container/30 rounded-lg p-2 h-full hover:shadow-md transition-shadow cursor-pointer" title={entry.courseId?.title || entry.course?.title || entry.title}>
                          <div className="font-label-sm text-label-sm font-semibold text-primary truncate">{(entry.courseId || entry.course || entry).courseCode}</div>
                          <div className="font-caption text-caption text-on-surface-variant truncate">{(entry.courseId || entry.course || entry).subjectId?.subjectName || (entry.courseId || entry.course || entry).title}</div>
                          <div className="font-caption text-caption text-secondary flex items-center gap-1 mt-1">
                            <span className="material-symbols-outlined text-[12px]">pin_drop</span>
                            <span>{getRoom(entry, dIdx, session.key)}</span>
                          </div>
                          <div className="font-caption text-caption text-on-surface-variant flex items-center gap-1 mt-1">
                            <span className="material-symbols-outlined text-[12px]">person</span>
                            <span>{(entry.courseId || entry.course || entry).teacherId?.name || 'GV'}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="h-full" />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {myCourses.length === 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-12 text-center">
          <span className="material-symbols-outlined text-[48px] text-outline mb-4 block">calendar_month</span>
          <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">Chưa có lịch học</h3>
          <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">Bạn chưa đăng ký lớp học phần nào.</p>
        </div>
      )}

      <div className="mt-6 space-y-4">
        <h3 className="font-headline-sm text-headline-sm text-on-surface">Chi tiết các lớp</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {myCourses.map(entry => {
            const course = entry.courseId || entry.course || entry;
            return (
              <div key={course._id} className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-outline-variant/20">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center font-bold">{course.courseCode.slice(0,2)}</div>
                  <div>
                    <h4 className="font-label-md text-label-md font-semibold text-on-surface">{course.courseCode}</h4>
                    <p className="font-caption text-caption text-on-surface-variant">{course.subjectId?.subjectName || course.title}</p>
                  </div>
                </div>
                {course.schedule && parseSchedule(course.schedule)?.map((s, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-on-surface-variant font-body-sm text-body-sm mb-1">
                    <span className="material-symbols-outlined text-[18px] text-primary">calendar_today</span>
                    <span>Thứ {s.dayOfWeek} • {s.session}</span>
                    <span className="text-outline">•</span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">pin_drop</span>
                      {s.room}
                    </span>
                  </div>
                ))}
                <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between">
                  <span className="font-caption text-caption text-on-surface-variant">{course.enrolledCount || 0} SV</span>
                  <span className="font-caption text-caption text-primary font-semibold">{entry.progress || course.progress || 0}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}