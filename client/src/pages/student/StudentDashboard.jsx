import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import enrollmentApi from '../../api/enrollmentApi';
import courseApi from '../../api/courseApi';
import LoadingSpinner from '../../components/LoadingSpinner';
import { getSessionCount } from '../../utils/scheduleHelper';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [myCourses, setMyCourses] = useState([]);
  const [pendingTasks, setPendingTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [coursesRes] = await Promise.all([
        enrollmentApi.getMyCourses()
      ]);
      const courses = coursesRes.data?.data || [];
      setMyCourses(courses);

      // Collect pending assignments from enrolled courses
      const tasks = [];
      courses.forEach(entry => {
        const course = entry.courseId || entry.course || entry;
        if (course?.assignments) {
          course.assignments.forEach(asg => {
            if (asg.dueDate && new Date(asg.dueDate) > new Date()) {
              const mySub = asg.mySubmission;
              if (!mySub || (asg.type === 'file_text' && asg.allowLateSubmission && !mySub.grade)) {
                tasks.push({ ...asg, courseCode: course.courseCode, courseId: course._id });
              }
            }
          });
        }
      });
      tasks.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
      setPendingTasks(tasks.slice(0, 3));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function calculateGPA(courses) {
    if (!courses.length) return 0;
    let totalPoints = 0, totalCredits = 0;
    courses.forEach(entry => {
      const course = entry.courseId || entry.course || entry;
      if (course?.finalGrade !== undefined && course?.subjectId?.credits) {
        totalPoints += course.finalGrade * course.subjectId.credits;
        totalCredits += course.subjectId.credits;
      }
    });
    return totalCredits ? Math.round((totalPoints / totalCredits) * 10) / 10 : 0;
  }

  if (loading) return <LoadingSpinner />;

  const gpa = calculateGPA(myCourses);
  const activeCourses = myCourses.filter(e => (e.courseId || e.course || e)?.isActive).length;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome Banner */}
      <section className="relative w-full rounded-2xl p-6 sm:p-8 mb-8 bg-gradient-to-r from-primary to-secondary text-white shadow-md overflow-hidden">
        <div className="absolute -right-16 -top-24 w-80 h-80 rounded-full bg-white/10 blur-3xl pointer-events-none" />
        <div className="absolute right-40 -bottom-20 w-60 h-60 rounded-full bg-sky-300/20 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full font-label-sm text-label-sm mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
              <span>HỌC KỲ II • 2025 - 2026</span>
            </div>
            <h1 className="font-headline-lg text-headline-lg tracking-tight mb-2">Xin chào, Sinh viên!</h1>
            <p className="font-body-md text-body-md text-white/90 leading-relaxed max-w-xl">
              Chúc bạn một ngày học tập hiệu quả. Hôm nay bạn có <span className="font-semibold underline decoration-white/50 underline-offset-2">{pendingTasks.length} bài tập cần nộp</span> sắp đến hạn.
            </p>
            <div className="flex items-center gap-3 mt-5">
              <Link to="/student/schedule" className="bg-surface-container-lowest text-primary hover:bg-surface-container-low font-label-md text-label-md px-5 py-2.5 rounded-xl shadow-sm inline-flex items-center gap-2 transition-all">
                <span className="material-symbols-outlined text-[20px]">calendar_month</span>
                <span>Xem thời khóa biểu</span>
              </Link>
              <Link to="/student/courses" className="bg-white/15 hover:bg-white/25 text-white font-label-md text-label-md px-4 py-2.5 rounded-xl backdrop-blur-sm transition-all inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]">menu_book</span>
                <span>Tài liệu học tập</span>
              </Link>
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl text-sm max-w-xs shrink-0 self-start lg:self-center shadow-inner">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-caption text-caption uppercase tracking-wider text-white/80 font-semibold">Buổi học tiếp theo</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full font-caption text-caption bg-error text-white font-semibold">Trực tiếp</span>
            </div>
            <div className="font-headline-sm text-headline-sm font-semibold text-white mb-1">
              CS402 lúc 14:00 hôm nay
            </div>
            <p className="font-body-sm text-body-sm text-white/80 mb-3">
              Phòng học trực tuyến Google Meet • TS. Hoàng Văn Nam
            </p>
            <div className="flex items-center justify-between pt-2">
              <span className="font-caption text-caption text-white/70">Mã phòng: CS402-WEB</span>
              <a className="text-white hover:underline font-label-sm text-label-sm font-semibold inline-flex items-center gap-1" href="#">
                Vào phòng
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm flex items-start justify-between hover:shadow-md transition-shadow">
          <div className="flex flex-col">
            <span className="font-body-sm text-body-sm text-on-surface-variant font-medium">Lớp đang học</span>
            <div className="flex items-baseline gap-2 mt-2 mb-1">
              <span className="font-headline-xl text-headline-xl text-on-surface font-bold tracking-tight">{activeCourses}</span>
              <span className="font-label-md text-label-md text-on-surface-variant">học phần</span>
            </div>
            <div className="inline-flex items-center gap-1 font-caption text-caption text-secondary font-semibold">
              <span className="material-symbols-outlined text-[14px]">add_circle</span>
              <span>+1 lớp đồ án chuyên ngành</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary shrink-0">
            <span className="material-symbols-outlined text-[26px]">school</span>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm flex items-start justify-between hover:shadow-md transition-shadow">
          <div className="flex flex-col">
            <span className="font-body-sm text-body-sm text-on-surface-variant font-medium">Bài sắp hết hạn</span>
            <div className="flex items-baseline gap-2 mt-2 mb-1">
              <span className="font-headline-xl text-headline-xl text-error font-bold tracking-tight">{pendingTasks.length}</span>
              <span className="font-label-md text-label-md text-on-surface-variant">nhiệm vụ</span>
            </div>
            <div className="inline-flex items-center gap-1 font-caption text-caption text-error font-semibold">
              <span className="material-symbols-outlined text-[14px]">alarm</span>
              <span>Hạn chót trong 24-48h</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-error-container flex items-center justify-center text-error shrink-0">
            <span className="material-symbols-outlined text-[26px]">pending_actions</span>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm flex items-start justify-between hover:shadow-md transition-shadow">
          <div className="flex flex-col">
            <span className="font-body-sm text-body-sm text-on-surface-variant font-medium">Điểm trung bình tích lũy</span>
            <div className="flex items-baseline gap-2 mt-2 mb-1">
              <span className="font-headline-xl text-headline-xl text-on-surface font-bold tracking-tight">{gpa || '—'}</span>
              <span className="font-label-md text-label-md text-on-surface-variant">/ 10.0</span>
            </div>
            <div className="inline-flex items-center gap-1 font-caption text-caption text-primary font-semibold">
              <span className="material-symbols-outlined text-[14px]">military_tech</span>
              <span>{gpa >= 8 ? 'Giỏi' : gpa >= 6.5 ? 'Khá' : gpa >= 5 ? 'Trung bình' : 'Cần cố gắng'}</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center text-primary-container shrink-0">
            <span className="material-symbols-outlined text-[26px]">grade</span>
          </div>
        </div>
      </section>

      {/* My Courses */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h2 className="font-headline-md text-headline-md text-on-surface font-bold">Lớp học của tôi</h2>
            <span className="bg-surface-container text-primary font-label-sm text-label-sm px-2.5 py-0.5 rounded-full font-semibold">{myCourses.length} lớp</span>
          </div>
          <Link to="/student/courses" className="font-label-md text-label-md text-primary font-semibold hover:text-primary-container inline-flex items-center gap-1 transition-colors">
            <span>Xem tất cả lớp học</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {myCourses.map((entry, idx) => {
            const course = entry.courseId || entry.course || entry;
            if (!course) return null;
            const progress = entry.progress || course.progress || 0;
            return (
              <div key={course._id || idx} className="bg-surface-container-lowest rounded-xl shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden">
                <div className="bg-gradient-to-r from-primary to-tertiary-container p-4 text-white relative">
                  <div className="flex items-center justify-between">
                    <span className="font-caption text-caption px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-white font-semibold tracking-wider">MÃ: {course.courseCode}</span>
                    <span className="font-caption text-caption px-2.5 py-0.5 rounded-full bg-white/30 text-white font-medium flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${course.isActive ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                      {course.isActive ? 'Đang diễn ra' : 'Đã kết thúc'}
                    </span>
                  </div>
                  <div className="mt-3 font-caption text-caption text-white/80">{course.subjectId?.credits || 3} Tín chỉ • {course.subjectId?.subjectName || course.title}</div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-1 leading-snug line-clamp-2">{course.subjectId?.subjectName || course.title}</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1.5 mb-4">
                      <span className="material-symbols-outlined text-[16px] text-outline">person</span>
                      {course.teacherId?.name || 'GV chưa phân công'}
                    </p>
                    <div className="mb-4">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="font-label-sm text-label-sm text-on-surface-variant font-medium">Tiến độ hoàn thành</span>
                        <span className="font-label-sm text-label-sm text-primary font-bold">{progress}%</span>
                      </div>
                      <div className="w-full bg-surface-container rounded-full h-2 overflow-hidden">
                        <div className="bg-primary h-2 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  </div>
                  <div className="pt-3 flex items-center justify-between">
                    <span className="font-caption text-caption text-outline">{getSessionCount(course.schedule)} buổi/tuần</span>
                    <Link to={`/student/courses/${course._id}`} className="bg-surface-container-low hover:bg-surface-container text-primary font-label-md text-label-md font-semibold px-4 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5">
                      <span>Vào lớp học</span>
                      <span className="material-symbols-outlined text-[16px]">login</span>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
          {myCourses.length === 0 && (
            <div className="col-span-3 bg-surface-container-lowest rounded-xl p-12 text-center">
              <span className="material-symbols-outlined text-[48px] text-outline mb-4 block">school</span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">Chưa đăng ký lớp học nào</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">Hãy đăng ký lớp học phần cho học kỳ này.</p>
              <Link to="/student/register-courses" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md shadow-sm">
                <span className="material-symbols-outlined text-[20px]">app_registration</span>
                <span>Đăng ký lớp học</span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Pending Tasks */}
      <section className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h2 className="font-headline-md text-headline-md text-on-surface font-bold">Việc cần làm ngay</h2>
            <span className="bg-error-container text-error font-label-sm text-label-sm px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
              {pendingTasks.length} việc cấp bách
            </span>
          </div>
          <span className="font-caption text-caption text-outline">Hạn nộp tự động đồng bộ theo múi giờ GMT+7</span>
        </div>
        <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
          {pendingTasks.length === 0 ? (
            <div className="p-8 text-center">
              <span className="material-symbols-outlined text-[48px] text-emerald mb-4 block">check_circle</span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">Không có bài tập gấp!</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">Tất cả bài tập đều đã nộp hoặc còn nhiều thời gian.</p>
            </div>
          ) : (
            pendingTasks.map((task, idx) => (
              <div key={task._id || idx} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-surface-container-low/60 transition-colors border-b border-outline-variant/20 last:border-0">
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${task.type === 'quiz' ? 'bg-tertiary-fixed text-on-tertiary-fixed' : 'bg-error-container/60 text-error'}`}>
                    <span className="material-symbols-outlined text-[22px]">{task.type === 'quiz' ? 'quiz' : 'assignment_late'}</span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <Link to={`/student/assignments/${task._id}`} className="font-headline-sm text-label-md text-on-surface font-bold hover:text-primary transition-colors cursor-pointer truncate">
                        {task.title}
                      </Link>
                      <span className="bg-error-container text-error font-caption text-caption px-2 py-0.5 rounded-full font-bold">Cấp bách</span>
                      <span className="bg-surface-container-highest text-secondary font-caption text-caption px-2 py-0.5 rounded-full font-medium">Chưa nộp</span>
                    </div>
                    <div className="flex items-center gap-3 text-on-surface-variant font-body-sm text-body-sm">
                      <span className="font-medium text-primary">{task.courseCode}</span>
                      <span className="text-outline">•</span>
                      <span className="flex items-center gap-1 text-error font-medium">
                        <span className="material-symbols-outlined text-[16px]">schedule</span>
                        {task.dueDate ? `${new Date(task.dueDate).toLocaleDateString('vi-VN')} ${new Date(task.dueDate).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}` : 'Không xác định'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 self-end md:self-center shrink-0">
                  <Link to={`/student/assignments/${task._id}`} className="bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md px-4 py-2 rounded-lg shadow-sm transition-all inline-flex items-center gap-1.5 active:scale-95">
                    <span className="material-symbols-outlined text-[18px]">{task.type === 'quiz' ? 'edit_note' : 'upload_file'}</span>
                    <span>{task.type === 'quiz' ? 'Làm bài' : 'Nộp bài'}</span>
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}