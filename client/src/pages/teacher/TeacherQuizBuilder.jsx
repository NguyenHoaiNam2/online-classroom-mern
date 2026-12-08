import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import assignmentApi from '../../api/assignmentApi';
import courseApi from '../../api/courseApi';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function TeacherQuizBuilder() {
  const { courseId: routeCourseId } = useParams();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    courseId: routeCourseId || '', type: 'quiz', title: '', description: '',
    dueDate: '', allowLateSubmission: false, maxScore: 10,
    questions: [{ text: '', options: ['', '', '', ''], correctIndex: 0 }]
  });
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  useEffect(() => {
    let active = true;
    courseApi.getMyTeaching()
      .then((res) => {
        if (active) setCourses(res.data?.data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingCourses(false);
      });
    return () => { active = false; };
  }, []);

  function addQuestion() {
    setFormData(prev => ({
      ...prev,
      questions: [...prev.questions, { text: '', options: ['', '', '', ''], correctIndex: 0 }]
    }));
  }

  function removeQuestion(index) {
    if (formData.questions.length <= 1) return;
    setFormData(prev => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index)
    }));
  }

  function updateQuestion(qIndex, field, value) {
    setFormData(prev => {
      const questions = [...prev.questions];
      questions[qIndex] = { ...questions[qIndex], [field]: value };
      return { ...prev, questions };
    });
  }

  function updateOption(qIndex, oIndex, value) {
    setFormData(prev => {
      const questions = [...prev.questions];
      const options = [...questions[qIndex].options];
      options[oIndex] = value;
      questions[qIndex] = { ...questions[qIndex], options };
      return { ...prev, questions };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!formData.courseId) return alert('Chọn lớp học');
    if (formData.questions.some(q => !q.text.trim() || q.options.some(opt => !opt.trim()))) {
      return alert('Điền đầy đủ nội dung câu hỏi và 4 đáp án');
    }
    setSubmitting(true);
    setError(null);
    try {
      await assignmentApi.create({
        ...formData,
        questions: formData.questions.map((q) => ({
          questionText: q.text.trim(),
          options: q.options.map((o) => o.trim()),
          correctIndex: Number(q.correctIndex ?? 0)
        }))
      });
      navigate(formData.courseId ? `/teacher/courses/${formData.courseId}` : '/teacher/courses');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <Link to="/teacher/courses" className="inline-flex items-center gap-1.5 text-primary hover:underline font-label-md text-label-md mb-4">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          <span>Quay lại</span>
        </Link>
        <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Tạo bài kiểm tra Trắc nghiệm</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Soạn thảo câu hỏi trắc nghiệm 4 đáp án, tự động chấm điểm</p>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm p-6 sm:p-8">
        {error && (
          <div className="mb-6 p-4 bg-error-container text-on-error-container rounded-lg font-body-sm text-body-sm flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">error</span>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Lớp học *</label>
            <select
              value={formData.courseId}
              onChange={e => setFormData({...formData, courseId: e.target.value})}
              required
              className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
            >
              <option value="">Chọn lớp học (chỉ lớp bạn dạy)</option>
              {courses.map(c => <option key={c._id} value={c._id}>{c.courseCode} - {c.title}</option>)}
            </select>
          </div>

          <div>
            <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Tiêu đề bài kiểm tra *</label>
            <input
              type="text"
              value={formData.title}
              onChange={e => setFormData({...formData, title: e.target.value})}
              required
              className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              placeholder="VD: Kiểm tra giữa kỳ - Chương 1 & 2"
            />
          </div>

          <div>
            <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Mô tả / Hướng dẫn</label>
            <textarea
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
              rows={3}
              className="w-full px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              placeholder="Hướng dẫn làm bài, thời gian, lưu ý..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Hạn nộp *</label>
              <input
                type="datetime-local"
                value={formData.dueDate}
                onChange={e => setFormData({...formData, dueDate: e.target.value})}
                required
                className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Điểm tối đa *</label>
              <input
                type="number"
                min="1"
                max="100"
                value={formData.maxScore}
                onChange={e => setFormData({...formData, maxScore: parseInt(e.target.value) || 10})}
                required
                className="w-full h-10 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" id="allowLate" checked={formData.allowLateSubmission} onChange={e => setFormData({...formData, allowLateSubmission: e.target.checked})} className="w-4 h-4 text-primary-container border-outline-variant rounded focus:ring-primary-container" />
            <label htmlFor="allowLate" className="font-body-sm text-body-sm text-on-surface">Cho phép nộp muộn (sau hạn nộp)</label>
          </div>

          <div className="border-t border-outline-variant/30 pt-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-label-md text-label-md font-semibold text-on-surface">Câu hỏi trắc nghiệm ({formData.questions.length})</h3>
              <button type="button" onClick={addQuestion} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-label-md text-label-md transition-colors">
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span>Thêm câu hỏi</span>
              </button>
            </div>

            <div className="space-y-4">
              {formData.questions.map((q, qIdx) => (
                <div key={qIdx} className="bg-surface-container-low p-4 rounded-lg space-y-3 border border-outline-variant/20">
                  <div className="flex items-center justify-between">
                    <span className="font-label-md text-label-md font-semibold text-on-surface">Câu {qIdx + 1}</span>
                    {formData.questions.length > 1 && (
                      <button type="button" onClick={() => removeQuestion(qIdx)} className="p-2 rounded-lg hover:bg-error-container/30 text-error hover:text-on-error transition-colors" title="Xóa câu hỏi">
                        <span className="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Nội dung câu hỏi *</label>
                    <input
                      type="text"
                      value={q.text}
                      onChange={e => updateQuestion(qIdx, 'text', e.target.value)}
                      required
                      className="w-full px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                      placeholder="Nhập câu hỏi..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={q.options[0]}
                      onChange={e => updateOption(qIdx, 0, e.target.value)}
                      placeholder="Đáp án A"
                      className="w-full px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                    />
                    <input
                      type="text"
                      value={q.options[1]}
                      onChange={e => updateOption(qIdx, 1, e.target.value)}
                      placeholder="Đáp án B"
                      className="w-full px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                    />
                    <input
                      type="text"
                      value={q.options[2]}
                      onChange={e => updateOption(qIdx, 2, e.target.value)}
                      placeholder="Đáp án C"
                      className="w-full px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                    />
                    <input
                      type="text"
                      value={q.options[3]}
                      onChange={e => updateOption(qIdx, 3, e.target.value)}
                      placeholder="Đáp án D"
                      className="w-full px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                    />
                  </div>

                  <div>
                    <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Đáp án đúng</label>
                    <select
                      value={q.correctIndex}
                      onChange={e => updateQuestion(qIdx, 'correctIndex', parseInt(e.target.value))}
                      className="w-full md:w-48 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                    >
                      <option value={0}>A: {q.options[0]}</option>
                      <option value={1}>B: {q.options[1]}</option>
                      <option value={2}>C: {q.options[2]}</option>
                      <option value={3}>D: {q.options[3]}</option>
                    </select>
                  </div>
                </div>
              ))}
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
                  <span className="material-symbols-outlined text-[20px]">quiz</span>
                  <span>Tạo bài kiểm tra</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}