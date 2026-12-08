import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import courseApi from '../../api/courseApi';
import assignmentApi from '../../api/assignmentApi';
import downloadFile from '../../utils/downloadHelper';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { parseSchedule, formatScheduleDisplay } from '../../utils/scheduleHelper';

export default function TeacherCourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token, registerSocketCleanup } = useAuth();
  const [course, setCourse] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeTab, setActiveTab] = useState('materials');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [materialForm, setMaterialForm] = useState({ title: '', type: 'pdf', file: null, contentOrUrl: '' });
  const [materialError, setMaterialError] = useState('');
  const [announcementContent, setAnnouncementContent] = useState('');
  const [assignmentForm, setAssignmentForm] = useState({ type: 'file_text', title: '', description: '', dueDate: '', allowLateSubmission: false, maxScore: 10, questions: [] });
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState(null);
  const [isLive, setIsLive] = useState(false);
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
      const [courseRes, studentsRes, messagesRes] = await Promise.all([
        courseApi.getDetail(id),
        courseApi.getStudents(id),
        courseApi.getMessages(id)
      ]);
      setCourse(courseRes.data?.data);
      setMaterials(courseRes.data?.data?.materials || []);
      setAnnouncements(courseRes.data?.data?.announcements || []);
      setAssignments(courseRes.data?.data?.assignments || []);
      setStudents(studentsRes.data?.data || []);
      setMessages(messagesRes.data?.data || []);
      setIsLive(courseRes.data?.data?.isLive || false);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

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

  async function handleToggleLive() {
    try {
      const newState = !isLive;
      await courseApi.toggleLive(id, newState);
      setIsLive(newState);
      setCourse(prev => prev ? { ...prev, isLive: newState } : null);
    } catch (err) {
      alert(err.message);
    }
  }

  const renderStudentsTab = () => (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Danh sách sinh viên & Tiến độ</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant">Theo dõi tiến độ học tập và điểm danh</p>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead className="bg-surface-container text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5 font-semibold">MSSV</th>
                <th className="py-3.5 px-5 font-semibold">Họ tên</th>
                <th className="py-3.5 px-5 font-semibold">Email</th>
                <th className="py-3.5 px-5 font-semibold">Ngày đăng ký</th>
                <th className="py-3.5 px-5 font-semibold">Tài liệu đã hoàn thành</th>
                <th className="py-3.5 px-5 font-semibold">Bài tập đã nộp</th>
                <th className="py-3.5 px-5 font-semibold">Tiến độ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-on-surface">
              {students.map((student, idx) => (
                <tr key={student._id || idx} className="hover:bg-surface-container-low/60 transition-colors">
                  <td className="py-4 px-5 font-medium text-on-surface">{student.userCode}</td>
                  <td className="py-4 px-5 text-on-surface">{student.name}</td>
                  <td className="py-4 px-5 text-on-surface-variant">{student.email}</td>
                  <td className="py-4 px-5 text-on-surface-variant">{student.enrolledAt ? new Date(student.enrolledAt).toLocaleDateString('vi-VN') : 'N/A'}</td>
                  <td className="py-4 px-5 text-on-surface-variant">{student.completedMaterials?.length || 0} / {materials.length}</td>
                  <td className="py-4 px-5 text-on-surface-variant">
                    {assignments.filter(a => {
                      const sub = student.mySubmissions?.find(s => s.assignmentId === a._id);
                      return sub && sub.grade !== null;
                    }).length} / {assignments.length}
                  </td>
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-2">
                      <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: `${student.progress || 0}%` }} />
                      </div>
                      <span className="font-label-md text-label-md font-semibold text-primary">{student.progress || 0}%</span>
                    </div>
                  </td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-on-surface-variant">Chưa có sinh viên nào đăng ký lớp này</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  async function handleMaterialSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setMaterialError('');
    try {
      const formData = new FormData();
      formData.append('title', materialForm.title);
      formData.append('type', materialForm.type);
      if (materialForm.type === 'pdf' && materialForm.file) {
        formData.append('file', materialForm.file);
      } else {
        formData.append('contentOrUrl', materialForm.contentOrUrl);
      }
      await courseApi.addMaterial(id, formData);
      setShowMaterialModal(false);
      fetchCourseData();
    } catch (err) {
      setMaterialError(err.response?.data?.message || err.message || 'Không thể tải tài liệu lên');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteMaterial(matId) {
    if (!window.confirm('Xóa tài liệu này?')) return;
    try {
      await courseApi.deleteMaterial(id, matId);
      fetchCourseData();
    } catch (err) {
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

  async function handleAnnouncementSubmit(e) {
    e.preventDefault();
    if (!announcementContent.trim()) return;
    setSubmitting(true);
    try {
      await courseApi.addAnnouncement(id, announcementContent.trim());
      setAnnouncementContent('');
      setShowAnnouncementModal(false);
      fetchCourseData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAssignmentSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await assignmentApi.create({ courseId: id, ...assignmentForm });
      setShowAssignmentModal(false);
      setAssignmentForm({ type: 'file_text', title: '', description: '', dueDate: '', allowLateSubmission: false, maxScore: 10, questions: [] });
      fetchCourseData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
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

  function openMaterialModal(material = null) {
    setMaterialError('');
    if (material) {
      setEditingMaterial(material);
      setMaterialForm({ title: material.title, type: material.type, file: null, contentOrUrl: material.contentOrUrl || '' });
    } else {
      setEditingMaterial(null);
      setMaterialForm({ title: '', type: 'pdf', file: null, contentOrUrl: '' });
    }
    setShowMaterialModal(true);
  }

  function openAnnouncementModal() {
    setAnnouncementContent('');
    setShowAnnouncementModal(true);
  }

  function openAssignmentModal() {
    setShowAssignmentModal(true);
  }

  const tabs = [
    { id: 'materials', label: 'Tài liệu', icon: 'folder_open', count: materials.length },
    { id: 'assignments', label: 'Bài tập', icon: 'assignment', count: assignments.length },
    { id: 'announcements', label: 'Thông báo', icon: 'campaign', count: announcements.length },
    { id: 'chat', label: 'Thảo luận', icon: 'forum', count: messages.length },
    { id: 'students', label: 'Sinh viên/Tiến độ', icon: 'groups', count: students.length }
  ];

  if (loading) return <LoadingSpinner />;

  const renderModals = () => (
    <>
      {/* Material Modal */}
      {showMaterialModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4">
          <div role="dialog" aria-modal="true" className="bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-4">{editingMaterial ? 'Sửa tài liệu' : 'Thêm tài liệu mới'}</h2>
            {materialError && (
              <div role="alert" className="mb-4 rounded-lg bg-error-container/70 border border-error/40 px-3 py-2 text-sm text-error font-medium">
                {materialError}
              </div>
            )}
            <form onSubmit={handleMaterialSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Tiêu đề *</label>
                  <input type="text" name="title" placeholder="Tiêu đề tài liệu" value={materialForm.title} onChange={e => setMaterialForm({...materialForm, title: e.target.value})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Loại tài liệu *</label>
                  <select name="type" value={materialForm.type} onChange={e => setMaterialForm({...materialForm, type: e.target.value, file: null, contentOrUrl: ''})} className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20">
                    <option value="pdf">PDF (Upload file)</option>
                    <option value="video">Video (Link YouTube/Drive)</option>
                    <option value="text">Văn bản (Nội dung trực tiếp)</option>
                  </select>
                </div>
                {materialForm.type === 'pdf' && (
                  <div>
                    <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">File PDF *</label>
                    <input type="file" name="file" accept=".pdf" onChange={e => setMaterialForm({...materialForm, file: e.target.files[0]})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                    <p className="font-caption text-caption text-on-surface-variant mt-1">Tối đa 20MB. Chỉ chấp nhận file .pdf</p>
                  </div>
                )}
                {materialForm.type === 'video' && (
                  <div>
                    <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Link Video *</label>
                    <input type="url" name="contentOrUrl" value={materialForm.contentOrUrl} onChange={e => setMaterialForm({...materialForm, contentOrUrl: e.target.value})} required placeholder="https://youtube.com/... hoặc https://drive.google.com/..." className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                  </div>
                )}
                {materialForm.type === 'text' && (
                  <div>
                    <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Nội dung *</label>
                    <textarea name="contentOrUrl" value={materialForm.contentOrUrl} onChange={e => setMaterialForm({...materialForm, contentOrUrl: e.target.value})} required rows={6} className="w-full px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" placeholder="Nội dung tài liệu..." />
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => { setShowMaterialModal(false); setEditingMaterial(null); setMaterialError(''); }} className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors">Hủy</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all disabled:opacity-50">{submitting ? 'Đang lưu...' : (editingMaterial ? 'Cập nhật' : 'Thêm')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Announcement Modal */}
      {showAnnouncementModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4">
          <div role="dialog" aria-modal="true" className="bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 w-full max-w-md p-6">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-4">Đăng thông báo mới</h2>
            <form onSubmit={handleAnnouncementSubmit}>
              <div>
                <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Nội dung *</label>
                <textarea name="content" value={announcementContent} onChange={e => setAnnouncementContent(e.target.value)} required rows={5} className="w-full px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" placeholder="Nội dung thông báo..." />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setShowAnnouncementModal(false)} className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors">Hủy</button>
                <button type="submit" disabled={submitting || !announcementContent.trim()} className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all disabled:opacity-50">{submitting ? 'Đang đăng...' : 'Đăng'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assignment Modal */}
      {showAssignmentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4">
          <div role="dialog" aria-modal="true" className="bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 w-full max-w-3xl p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-4">Tạo bài tập mới</h2>
            <form onSubmit={handleAssignmentSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Loại bài tập *</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAssignmentForm({ ...assignmentForm, type: 'file_text' })}
                      className={`h-10 px-3 rounded-lg font-label-md text-label-md font-semibold border transition-all ${assignmentForm.type === 'file_text' ? 'bg-blue-600 text-white border-blue-600' : 'bg-surface text-on-surface border-outline-variant/40 hover:bg-surface-container'}`}
                    >
                      File/Text (Nộp file)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssignmentForm({
                        ...assignmentForm,
                        type: 'quiz',
                        questions: assignmentForm.questions.length ? assignmentForm.questions : [{ questionText: '', options: ['', '', '', ''], correctIndex: 0 }]
                      })}
                      className={`h-10 px-3 rounded-lg font-label-md text-label-md font-semibold border transition-all ${assignmentForm.type === 'quiz' ? 'bg-blue-600 text-white border-blue-600' : 'bg-surface text-on-surface border-outline-variant/40 hover:bg-surface-container'}`}
                    >
                      Trắc nghiệm
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Tiêu đề *</label>
                  <input type="text" name="title" placeholder="Tiêu đề bài tập" value={assignmentForm.title} onChange={e => setAssignmentForm({...assignmentForm, title: e.target.value})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Mô tả</label>
                  <textarea name="description" value={assignmentForm.description} onChange={e => setAssignmentForm({...assignmentForm, description: e.target.value})} rows={3} className="w-full px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Hạn nộp *</label>
                    <input type="datetime-local" name="dueDate" value={assignmentForm.dueDate} onChange={e => setAssignmentForm({...assignmentForm, dueDate: e.target.value})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                  </div>
                  <div>
                    <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Điểm tối đa *</label>
                    <input type="number" name="maxScore" min="1" max="100" value={assignmentForm.maxScore} onChange={e => setAssignmentForm({...assignmentForm, maxScore: parseInt(e.target.value) || 10})} required className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="allowLate" checked={assignmentForm.allowLateSubmission} onChange={e => setAssignmentForm({...assignmentForm, allowLateSubmission: e.target.checked})} className="w-4 h-4 text-primary-container border-outline-variant rounded focus:ring-primary-container" />
                  <label htmlFor="allowLate" className="font-body-sm text-body-sm text-on-surface">Cho phép nộp muộn</label>
                </div>
                {assignmentForm.type === 'quiz' && (
                  <div className="border-t border-outline-variant/30 pt-4">
                    <h3 className="font-label-md text-label-md font-semibold text-on-surface mb-3">Câu hỏi trắc nghiệm</h3>
                    <div className="space-y-3">
                      {assignmentForm.questions.map((q, qi) => (
                        <div key={qi} className="bg-surface-container-low p-3 rounded-lg space-y-2">
                          <input type="text" placeholder={`Câu ${qi + 1}: Nội dung câu hỏi`} value={q.questionText ?? q.text ?? ''} onChange={e => { const qs = [...assignmentForm.questions]; qs[qi] = {...q, questionText: e.target.value}; setAssignmentForm({...assignmentForm, questions: qs}); }} className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                          <div className="grid grid-cols-2 gap-2">
                            {[0, 1, 2, 3].map(optIdx => (
                              <div key={optIdx} className="flex items-center gap-2">
                                <input
                                  type="radio"
                                  name={`correct-${qi}`}
                                  aria-label={`Đáp án đúng ${String.fromCharCode(65 + optIdx)}`}
                                  checked={(q.correctIndex ?? 0) === optIdx}
                                  onChange={() => {
                                    const qs = [...assignmentForm.questions];
                                    qs[qi] = { ...q, correctIndex: optIdx };
                                    setAssignmentForm({ ...assignmentForm, questions: qs });
                                  }}
                                />
                                <input
                                  type="text"
                                  placeholder={`Đáp án ${String.fromCharCode(65 + optIdx)}`}
                                  value={q.options?.[optIdx] || ''}
                                  onChange={e => {
                                    const qs = [...assignmentForm.questions];
                                    const opts = [...(q.options || ['', '', '', ''])];
                                    opts[optIdx] = e.target.value;
                                    qs[qi] = { ...q, options: opts };
                                    setAssignmentForm({ ...assignmentForm, questions: qs });
                                  }}
                                  className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                                />
                              </div>
                            ))}
                          </div>
                          <select value={q.correctIndex ?? 0} onChange={e => { const qs = [...assignmentForm.questions]; qs[qi] = {...q, correctIndex: parseInt(e.target.value)}; setAssignmentForm({...assignmentForm, questions: qs}); }} className="w-full md:w-48 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20">
                            <option value={0}>Đáp án đúng: A</option>
                            <option value={1}>Đáp án đúng: B</option>
                            <option value={2}>Đáp án đúng: C</option>
                            <option value={3}>Đáp án đúng: D</option>
                          </select>
                          {assignmentForm.questions.length > 1 && (
                            <button type="button" onClick={() => { const qs = assignmentForm.questions.filter((_, i) => i !== qi); setAssignmentForm({...assignmentForm, questions: qs}); }} className="text-error hover:underline font-body-sm text-body-sm">Xóa câu hỏi</button>
                          )}
                        </div>
                      ))}
                      <button type="button" onClick={() => setAssignmentForm({...assignmentForm, questions: [...assignmentForm.questions, { questionText: '', options: ['','','',''], correctIndex: 0 }]})} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-label-md text-label-md transition-colors">
                        <span className="material-symbols-outlined text-[18px]">add</span>
                        <span>Thêm câu hỏi</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setShowAssignmentModal(false)} className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors">Hủy</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all disabled:opacity-50">{submitting ? 'Đang tạo...' : 'Tạo bài tập'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
      {renderModals()}
      {/* Course Header */}
      <div className="bg-surface-container-lowest rounded-xl shadow-[0_1px_4px_rgba(11,28,48,0.04)] p-4 sm:p-6 mb-6 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-primary/5 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="font-caption text-caption font-bold bg-primary-fixed text-on-primary-fixed px-3 py-1 rounded-full uppercase tracking-wider">MÃ LỚP: {course?.courseCode}</span>
              <span className="inline-flex items-center gap-1.5 font-caption text-caption font-semibold bg-surface-container-high text-secondary px-3 py-1 rounded-full">
                <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald animate-pulse' : 'bg-outline'}`} />
                {isLive ? 'Đang trực tiếp' : 'Đang diễn ra'}
              </span>
            </div>
            <h1 className="font-headline-md sm:font-headline-lg text-headline-md sm:text-headline-lg font-bold text-on-surface tracking-tight mb-2">{course?.subjectId?.subjectName || course?.title}</h1>
            <div className="flex flex-wrap items-center gap-y-2 gap-x-4 font-body-sm text-body-sm text-on-surface-variant mb-4">
              <div className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-[20px]">person_outline</span>
                <span>Giảng viên: <strong className="text-on-surface font-medium">{course?.teacherId?.name}</strong></span>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-secondary text-[20px]">calendar_month</span>
                <span>{course?.schedule ? formatScheduleDisplay(course.schedule) : 'Chưa có lịch'}</span>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-tertiary text-[20px]">videocam</span>
                <span>{course?.meetingUrl ? 'Phòng học Online' : 'Chưa có link meeting'}</span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 pt-2">
              <div className="flex items-center justify-between sm:justify-start gap-3 w-full sm:w-auto">
                <span className="font-label-md text-label-md font-semibold text-on-surface">Tiến độ:</span>
                <span className="font-label-md text-label-md font-bold text-primary">{course?.progress || 0}%</span>
              </div>
              <div className="w-full sm:w-64 h-2.5 bg-surface-container rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: `${course?.progress || 0}%` }} />
              </div>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0 lg:w-64">
            <button type="button" onClick={handleToggleLive} role="switch" aria-checked={isLive} className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg font-label-md text-label-md font-semibold shadow-sm transition-all active:scale-[0.98] ${isLive ? 'bg-emerald-600 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>
              <span className="material-symbols-outlined text-[20px]">{isLive ? 'radio_button_on' : 'video_camera_front'}</span>
              <span>{isLive ? 'Tắt buổi học Online' : 'Mở buổi học Online'}</span>
            </button>
            <Link to={`/teacher/courses/${id}/edit`} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md font-medium transition-colors">
              <span className="material-symbols-outlined text-outline text-[18px]">edit</span>
              <span>Chỉnh sửa lớp</span>
            </Link>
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
              <span className="material-symbols-outlined text-[20px]">{activeTab === tab.id ? tab.icon.replace('_outline', '') : tab.icon}</span>
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span className={`font-caption text-caption font-semibold px-2 py-0.5 rounded-full ${activeTab === tab.id ? 'bg-primary-fixed text-on-primary-fixed' : 'bg-surface-container-high text-secondary'}`}>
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
              <button onClick={() => openMaterialModal()} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all">
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span>Thêm tài liệu</span>
              </button>
            </div>
          </div>

          {/* Material Modules */}
          <div className="space-y-4">
            {materials.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-xl p-12 text-center">
                <span className="material-symbols-outlined text-[48px] text-outline mb-4 block">folder_open</span>
                <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">Chưa có tài liệu nào</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">Nhấn "Thêm tài liệu" để tải lên PDF, video hoặc tài liệu văn bản.</p>
                <button onClick={() => openMaterialModal()} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md shadow-sm">
                  <span className="material-symbols-outlined text-[20px]">add</span>
                  <span>Thêm tài liệu đầu tiên</span>
                </button>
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
                            <span>Tải xuống</span>
                          </button>
                        )}
                        <button onClick={() => openMaterialModal(material)} className="p-2 rounded-lg bg-surface-container-lowest hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors" title="Sửa">
                          <span className="material-symbols-outlined text-[20px]">edit</span>
                        </button>
                        <button onClick={() => handleDeleteMaterial(material._id)} className="p-2 rounded-lg bg-surface-container-lowest hover:bg-surface-container text-error hover:text-on-error transition-colors" title="Xóa">
                          <span className="material-symbols-outlined text-[20px]">delete</span>
                        </button>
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
              <p className="font-body-sm text-body-sm text-on-surface-variant">Quản lý bài tập file/text và trắc nghiệm</p>
            </div>
            <button onClick={openAssignmentModal} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md shadow-sm hover:opacity-90 active:scale-[0.98] transition-all">
              <span className="material-symbols-outlined text-[20px]">add</span>
              <span>Tạo bài tập mới</span>
            </button>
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
                  {assignments.map((assignment, idx) => (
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
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-caption text-caption font-semibold ${assignment.dueDate && new Date(assignment.dueDate) < new Date() ? 'bg-error-container text-on-error-container' : 'bg-emerald-container text-on-emerald-container'}`}>
                          {assignment.dueDate && new Date(assignment.dueDate) < new Date() ? 'Đã hết hạn' : 'Đang mở'}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link to={`/teacher/assignments/${assignment._id}/grading`} className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-sm text-label-sm hover:opacity-90 transition-all inline-flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[16px]">grading</span>
                            <span>Chấm điểm</span>
                          </Link>
                          <button className="p-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-error hover:text-on-error transition-colors" title="Xóa">
                            <span className="material-symbols-outlined text-[20px]">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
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
              <p className="font-body-sm text-body-sm text-on-surface-variant">Đăng thông báo mới đến toàn bộ sinh viên trong lớp</p>
            </div>
            <button onClick={openAnnouncementModal} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md shadow-sm hover:opacity-90 active:scale-[0.98] transition-all">
              <span className="material-symbols-outlined text-[20px]">add</span>
              <span>Đăng thông báo</span>
            </button>
          </div>

          <div className="space-y-3">
            {announcements.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-xl p-12 text-center">
                <span className="material-symbols-outlined text-[48px] text-outline mb-4 block">campaign</span>
                <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">Chưa có thông báo nào</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">Nhấn "Đăng thông báo" để gửi thông báo đầu tiên.</p>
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

      {activeTab === 'students' && renderStudentsTab()}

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
                disabled={!newMessage.trim() || !socket?.connected || submitting}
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