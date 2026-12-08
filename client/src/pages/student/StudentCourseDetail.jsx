import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import courseApi from '../../api/courseApi';
import enrollmentApi from '../../api/enrollmentApi';
import downloadFile from '../../utils/downloadHelper';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { parseSchedule } from '../../utils/scheduleHelper';

export default function StudentCourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token, registerSocketCleanup } = useAuth();
  const [course, setCourse] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeTab, setActiveTab] = useState('materials');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState(null);
  const [completedMaterials, setCompletedMaterials] = useState(new Set());
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchCourseData = useCallback(async () => {
    setLoading(true);
    try {
      const [courseRes, enrollmentRes, messagesRes] = await Promise.all([
        courseApi.getDetail(id),
        enrollmentApi.getMyCourses(),
        courseApi.getMessages(id)
      ]);
      const courseData = courseRes.data?.data;
      setCourse(courseData);
      setMaterials(courseData?.materials || []);
      setAnnouncements(courseData?.announcements || []);
      setAssignments(courseData?.assignments || []);
      setMessages(messagesRes.data?.data || []);
      setIsLive(courseData?.isLive || false);

      // Get completed materials from enrollment
      const enrollment = enrollmentRes.data?.data?.find(
        e => (e.courseId?._id || e.course?._id || e._id) === id
      );
      if (enrollment?.completedMaterials) {
        setCompletedMaterials(new Set(enrollment.completedMaterials.map(m => m.materialId || m)));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    fetchCourseData();
  }, [fetchCourseData]);

  useEffect(() => {
    if (!token) return;
    const socketInstance = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5001', {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    socketInstance.on('connect', () => {
      socketInstance.emit('join_course', id);
    });

    socketInstance.on('receive_message', (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    setSocket(socketInstance);
    const unregister = registerSocketCleanup(() => {
      socketInstance.off('receive_message');
      socketInstance.disconnect();
    });

    return () => {
      unregister();
      socketInstance.off('receive_message');
      socketInstance.disconnect();
    };
  }, [token, id, registerSocketCleanup]);

  async function handleToggleProgress(materialId) {
    const prevCompleted = new Set(completedMaterials);
    const newCompleted = new Set(completedMaterials);
    if (newCompleted.has(materialId)) {
      newCompleted.delete(materialId);
    } else {
      newCompleted.add(materialId);
    }
    setCompletedMaterials(newCompleted);
    try {
      const res = await enrollmentApi.toggleProgress(id, materialId);
      const serverProgress = res.data?.data?.progress;
      if (typeof serverProgress === 'number') {
        setCourse(prev => prev ? { ...prev, progress: serverProgress } : prev);
      }
    } catch (err) {
      // Revert on error
      setCompletedMaterials(prevCompleted);
      alert(err.message);
    }
  }

  async function handleDownloadMaterial(matId, fileName) {
    try {
      await downloadFile(`/courses/${id}/materials/${matId}/download`, fileName);
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleSendMessage(e) {
    e.preventDefault();
    if (!newMessage.trim() || !socket) return;
    socket.emit('send_message', { courseId: id, content: newMessage.trim() }, (response) => {
      if (response.success) {
        setNewMessage('');
      } else {
        alert(response.message);
      }
    });
  }

  const tabs = [
    { id: 'materials', label: 'Tài liệu', icon: 'folder_open', count: materials.length },
    { id: 'assignments', label: 'Bài tập', icon: 'assignment', count: assignments.filter(a => a.type === 'file_text').length },
    { id: 'announcements', label: 'Thông báo', icon: 'campaign', count: announcements.length },
    { id: 'chat', label: 'Thảo luận', icon: 'forum', count: messages.length }
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
      {/* Course Header */}
      <div className="bg-surface-container-lowest rounded-xl shadow-[0_1px_4px_rgba(11,28,48,0.04)] p-4 sm:p-6 mb-6 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-primary/5 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Link to="/student/courses" className="group inline-flex items-center gap-1.5 text-primary hover:text-on-primary-fixed-variant font-label-md text-label-md font-semibold transition-colors mb-2">
                <span className="material-symbols-outlined text-[18px] transition-transform group-hover:-translate-x-1">arrow_back</span>
                <span>Quay lại Lớp học của tôi</span>
              </Link>
              <span className="font-caption text-caption font-bold bg-primary-fixed text-on-primary-fixed px-3 py-1 rounded-full uppercase tracking-wider">MÃ LỚP: {course?.courseCode}</span>
              <span className="inline-flex items-center gap-1.5 font-caption text-caption font-semibold bg-surface-container-high text-secondary px-3 py-1 rounded-full">
                <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald animate-pulse' : 'bg-outline'}`} />
                {isLive ? 'Đang trực tiếp' : 'Đang diễn ra'}
              </span>
              <span className="font-caption text-caption text-on-surface-variant bg-surface-container-low px-2.5 py-1 rounded-full">{course?.subjectId?.credits || 3} Tín chỉ</span>
            </div>
            <h1 className="font-headline-md sm:font-headline-lg text-headline-md sm:text-headline-lg font-bold text-on-surface tracking-tight mb-2">{course?.subjectId?.subjectName || course?.title}</h1>
            <div className="flex flex-wrap items-center gap-y-2 gap-x-4 font-body-sm text-body-sm text-on-surface-variant mb-4">
              <div className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-[20px]">person_outline</span>
                <span>Giảng viên: <strong className="text-on-surface font-medium">{course?.teacherId?.name}</strong></span>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-secondary text-[20px]">calendar_month</span>
                <span>{course?.schedule ? parseSchedule(course.schedule)?.map(s => `Thứ ${s.dayOfWeek} ${s.session}`).join(', ') : 'Chưa có lịch'}</span>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-tertiary text-[20px]">videocam</span>
                <span>{course?.meetingUrl ? 'Phòng học Online' : 'Chưa có link meeting'}</span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 pt-2">
              {(() => {
                const totalItems = materials.length + assignments.length;
                const gradedAssignments = assignments.filter(a => a.mySubmission && a.mySubmission.grade !== null && a.mySubmission.grade !== undefined).length;
                const progressPct = totalItems > 0
                  ? Math.round(((completedMaterials.size + gradedAssignments) / totalItems) * 100)
                  : (course?.progress || 0);
                return (
                  <>
                    <div className="flex items-center justify-between sm:justify-start gap-3 w-full sm:w-auto">
                      <span className="font-label-md text-label-md font-semibold text-on-surface">Tiến độ học tập:</span>
                      <span className="font-label-md text-label-md font-bold text-primary">{progressPct}%</span>
                    </div>
                    <div className="w-full sm:w-72 h-2.5 bg-surface-container rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all duration-700 ease-out" style={{ width: `${progressPct}%` }} />
                    </div>
                  </>
                );
              })()}
              <span className="font-caption text-caption text-on-surface-variant font-medium">({parseSchedule(course?.schedule)?.length || 0} buổi học)</span>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0 lg:w-64">
            {isLive && course?.meetingUrl && (
              <a href={course.meetingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-emerald-container text-on-emerald-container font-label-md text-label-md font-semibold shadow-sm hover:opacity-90 active:scale-[0.98] transition-all">
                <span className="material-symbols-outlined text-[20px]">video_camera_front</span>
                <span>Vào buổi học Online</span>
              </a>
            )}
            <button className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md font-medium transition-colors">
              <span className="material-symbols-outlined text-outline text-[18px]">calendar_today</span>
              <span>Lịch học chi tiết</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="bg-surface-container-lowest rounded-xl shadow-[0_1px_4px_rgba(11,28,48,0.03)] px-4 sm:px-6 pt-2 mb-6 overflow-x-auto">
        <div className="flex items-center gap-4 min-w-max">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`group relative pb-3.5 pt-2 flex items-center gap-2 font-label-md text-label-md font-semibold transition-colors ${activeTab === tab.id ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
            >
              <span className="material-symbols-outlined text-[20px]">{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span className={`font-caption text-caption font-semibold px-2 py-0.5 rounded-full ${activeTab === tab.id ? 'bg-primary-fixed text-on-primary-fixed' : activeTab === 'assignments' ? 'bg-error-container text-on-error-container' : activeTab === 'announcements' ? 'bg-surface-container-high text-secondary' : 'bg-surface-container px-2 py-0.5 rounded-full'}`}>
                  {tab.count}
                </span>
              )}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-t-full" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'materials' && (
        <div className="space-y-6">
          {/* Material Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="relative w-full lg:max-w-md">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-[20px] pointer-events-none">search</span>
              <input type="text" placeholder="Tìm kiếm tài liệu, slide, mã nguồn..." className="w-full h-11 pl-11 pr-4 bg-surface-container-lowest rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline shadow-[0_1px_3px_rgba(11,28,48,0.03)] focus:outline-none focus:bg-surface-container-low transition-colors" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button className="px-3.5 py-2 rounded-lg font-label-md text-label-md font-semibold bg-primary text-on-primary shadow-sm transition-all">Tất cả chương</button>
              <button className="px-3.5 py-2 rounded-lg font-label-md text-label-md font-medium bg-surface-container-lowest hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors">Slide bài giảng</button>
              <button className="px-3.5 py-2 rounded-lg font-label-md text-label-md font-medium bg-surface-container-lowest hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors">Video ghi hình</button>
              <button className="px-3.5 py-2 rounded-lg font-label-md text-label-md font-medium bg-surface-container-lowest hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors">Source code & Lab</button>
            </div>
          </div>

          {/* Material Modules */}
          <div className="space-y-4">
            {materials.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-xl p-12 text-center">
                <span className="material-symbols-outlined text-[48px] text-outline mb-4 block">folder_open</span>
                <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">Chưa có tài liệu nào</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Giảng viên chưa tải lên tài liệu cho lớp học này.</p>
              </div>
            ) : (
              materials.map((material, idx) => (
                <div key={material._id || idx} className="bg-surface-container-lowest rounded-xl shadow-[0_1px_4px_rgba(11,28,48,0.03)] overflow-hidden">
                  <div className="p-4 sm:p-6 lg:p-8 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${material.type === 'pdf' ? 'bg-error-container text-on-error-container' : material.type === 'video' ? 'bg-secondary-fixed text-on-secondary-fixed' : 'bg-tertiary-fixed text-on-tertiary-fixed'}`}>
                          <span className="material-symbols-outlined text-[28px]">{material.type === 'pdf' ? 'picture_as_pdf' : material.type === 'video' ? 'play_circle' : 'menu_book'}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className={`font-caption text-caption font-bold px-2 py-0.5 rounded-full ${material.type === 'pdf' ? 'bg-error-container text-on-error-container' : material.type === 'video' ? 'bg-secondary-fixed text-on-secondary-fixed' : 'bg-tertiary-fixed text-on-tertiary-fixed'}`}>
                              {material.type.toUpperCase()}
                            </span>
                            {completedMaterials.has(material._id) && (
                              <span className="font-caption text-caption font-semibold bg-surface-container-highest text-primary px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                                <span className="material-symbols-outlined text-[14px]">check</span>
                                Đã hoàn thành
                              </span>
                            )}
                          </div>
                          <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface tracking-tight mb-1">{material.title}</h3>
                          <p className="font-caption text-caption text-on-surface-variant">
                            {material.fileName ? `${material.fileName}${Number.isFinite(material.fileSize) ? ` • ${(material.fileSize / 1024 / 1024).toFixed(1)} MB` : ''}` : material.contentOrUrl?.slice(0, 100)}
                            {material.createdAt ? ` • Cập nhật: ${new Date(material.createdAt).toLocaleDateString('vi-VN')}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {material.type === 'pdf' && (
                          <button onClick={() => handleDownloadMaterial(material._id, material.fileName || 'document.pdf')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-on-primary-fixed-variant text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all">
                            <span className="material-symbols-outlined text-[18px]">download</span>
                            <span>Tải PDF</span>
                          </button>
                        )}
                        <button
                          onClick={() => handleToggleProgress(material._id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg font-label-md text-label-md font-medium transition-colors ${completedMaterials.has(material._id) ? 'bg-emerald-container text-on-emerald-container' : 'bg-surface-container hover:bg-surface-container-high text-on-surface'}`}
                        >
                          <span className="material-symbols-outlined text-[18px]">{completedMaterials.has(material._id) ? 'check_box' : 'check_box_outline_blank'}</span>
                          <span>{completedMaterials.has(material._id) ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}</span>
                        </button>
                        {material.type === 'video' && material.contentOrUrl && (
                          <a href={material.contentOrUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-on-primary-fixed-variant text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all">
                            <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                            <span>Xem video</span>
                          </a>
                        )}
                        {material.type === 'text' && /^https?:\/\//i.test(material.contentOrUrl || '') && (
                          <a href={material.contentOrUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md font-semibold transition-colors">
                            <span className="material-symbols-outlined text-[18px]">chrome_reader_mode</span>
                            <span>Mở bài đọc</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'assignments' && (
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Danh sách bài tập</h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">Các bài tập file/text và trắc nghiệm của lớp học</p>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-body-sm text-body-sm">
                <thead className="bg-surface-container text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-5 font-semibold">Loại</th>
                    <th className="py-3.5 px-5 font-semibold">Tiêu đề</th>
                    <th className="py-3.5 px-5 font-semibold">Hạn nộp</th>
                    <th className="py-3.5 px-5 font-semibold">Điểm tối đa</th>
                    <th className="py-3.5 px-5 font-semibold">Trạng thái</th>
                    <th className="py-3.5 px-5 font-semibold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20 text-on-surface">
                  {assignments.map((assignment, idx) => {
                    const mySub = assignment.mySubmission;
                    const isSubmitted = !!mySub;
                    const isGraded = mySub?.grade !== null && mySub?.grade !== undefined;
                    const isLate = assignment.dueDate && new Date(assignment.dueDate) < new Date() && !isSubmitted;
                    return (
                      <tr key={assignment._id || idx} className="hover:bg-surface-container-low/60 transition-colors">
                        <td className="py-4 px-5">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-caption text-caption font-semibold ${assignment.type === 'quiz' ? 'bg-tertiary-fixed text-on-tertiary-fixed' : 'bg-primary-fixed text-on-primary-fixed'}`}>
                            {assignment.type === 'quiz' ? 'Trắc nghiệm' : 'File/Text'}
                          </span>
                        </td>
                        <td className="py-4 px-5 font-medium text-on-surface">{assignment.title}</td>
                        <td className="py-4 px-5 text-on-surface-variant">{assignment.dueDate ? new Date(assignment.dueDate).toLocaleString('vi-VN') : 'Không có'}</td>
                        <td className="py-4 px-5 font-label-md text-label-md font-semibold text-primary">{assignment.maxScore}</td>
                        <td className="py-4 px-5">
                          {isGraded ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-container text-on-emerald-container font-caption text-caption font-semibold">
                              Đã chấm: {mySub.grade}/{assignment.maxScore}
                            </span>
                          ) : isSubmitted ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-caption text-caption font-semibold">
                              Đã nộp - Chờ chấm
                            </span>
                          ) : isLate ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container font-caption text-caption font-semibold">
                              Quá hạn
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-container text-on-emerald-container font-caption text-caption font-semibold">
                              Chưa nộp
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-5 text-right">
                          <Link to={`/student/assignments/${assignment._id}`} className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm transition-all inline-flex items-center gap-1.5 ${isGraded ? 'bg-surface-container-low text-on-surface' : assignment.type === 'quiz' ? 'bg-tertiary-container text-on-tertiary-container' : 'bg-primary-container text-on-primary'}`}>
                            <span className="material-symbols-outlined text-[16px]">{isGraded ? 'visibility' : assignment.type === 'quiz' ? 'edit_note' : 'upload_file'}</span>
                            <span>{isGraded ? 'Xem kết quả' : assignment.type === 'quiz' ? 'Làm bài' : 'Nộp bài'}</span>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                  {assignments.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-on-surface-variant">Chưa có bài tập nào</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'announcements' && (
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Thông báo lớp học</h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">Các thông báo từ giảng viên</p>
            </div>
          </div>

          <div className="space-y-3">
            {announcements.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-xl p-12 text-center">
                <span className="material-symbols-outlined text-[48px] text-outline mb-4 block">campaign</span>
                <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">Chưa có thông báo nào</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Giảng viên chưa đăng thông báo nào cho lớp học này.</p>
              </div>
            ) : (
              announcements.map((ann, idx) => (
                <div key={ann._id || idx} className="bg-surface-container-lowest rounded-xl p-4 sm:p-6 shadow-[0_1px_4px_rgba(11,28,48,0.03)]">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[22px]">campaign</span>
                      </div>
                      <div>
                        <p className="font-body-md text-body-md text-on-surface">{ann.content}</p>
                        <span className="font-caption text-caption text-on-surface-variant">{new Date(ann.createdAt).toLocaleString('vi-VN')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'chat' && (
        <div className="h-[600px] bg-surface-container-lowest rounded-xl shadow-[0_1px_4px_rgba(11,28,48,0.03)] flex flex-col overflow-hidden">
          <div className="p-4 border-b border-outline-variant/30 bg-surface-container-low/50">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">forum</span>
              </div>
              <div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Thảo luận lớp {course?.courseCode}</h3>
                <p className="font-caption text-caption text-on-surface-variant">{messages.length} tin nhắn</p>
              </div>
              <div className="flex-1" />
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-caption text-caption font-semibold ${socket?.connected ? 'bg-emerald-container text-on-emerald-container' : 'bg-error-container text-on-error-container'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${socket?.connected ? 'bg-emerald animate-pulse' : 'bg-error'}`} />
                {socket?.connected ? 'Đã kết nối' : 'Mất kết nối'}
              </span>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={messagesEndRef}>
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <span className="material-symbols-outlined text-[48px] text-outline mb-4">forum</span>
                <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">Chưa có tin nhắn nào</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Hãy là người bắt đầu cuộc thảo luận!</p>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div key={msg._id || idx} className={`flex gap-3 ${msg.senderId?._id === user?._id ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-label-sm text-label-sm font-bold shrink-0 ${msg.senderId?._id === user?._id ? 'bg-primary-container text-on-primary-container' : 'bg-secondary-fixed text-on-secondary-fixed'}`}>
                    {(msg.senderId?.name || 'U').split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase()}
                  </div>
                  <div className={`max-w-[70%] ${msg.senderId?._id === user?._id ? 'text-right' : ''}`}>
                    <div className={`bg-surface-container-low rounded-2xl p-3 ${msg.senderId?._id === user?._id ? 'rounded-tr-sm' : 'rounded-tl-sm'}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-label-sm text-label-sm font-semibold text-on-surface">{msg.senderId?.name}</span>
                        <span className={`font-caption text-caption px-1.5 py-0.5 rounded-full ${msg.senderId?.role === 'teacher' ? 'bg-tertiary-fixed text-on-tertiary-fixed' : msg.senderId?.role === 'admin' ? 'bg-error-container text-on-error-container' : 'bg-primary-fixed text-on-primary-fixed'}`}>
                          {msg.senderId?.role}
                        </span>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface">{msg.content}</p>
                    </div>
                    <span className="font-caption text-caption text-on-surface-variant mt-1 block">{new Date(msg.createdAt).toLocaleString('vi-VN')}</span>
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
          <form onSubmit={handleSendMessage} className="p-4 border-t border-outline-variant/30 bg-surface-container-low/50">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                placeholder="Nhập tin nhắn..."
                className="flex-1 h-11 px-4 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                disabled={!socket?.connected}
              />
              <button
                type="submit"
                disabled={!newMessage.trim() || !socket?.connected}
                className="px-4 py-2.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[20px]">send</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}