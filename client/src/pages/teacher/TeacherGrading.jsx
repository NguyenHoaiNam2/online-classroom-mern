import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import assignmentApi from '../../api/assignmentApi';
import submissionApi from '../../api/submissionApi';
import downloadFile from '../../utils/downloadHelper';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function TeacherGrading() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [gradeForms, setGradeForms] = useState({});
  const [submittingId, setSubmittingId] = useState(null);

  useEffect(() => {
    fetchData();
  }, [id]);

  async function fetchData() {
    setLoading(true);
    try {
      const [assignmentRes, submissionsRes] = await Promise.all([
        assignmentApi.getDetail(id),
        assignmentApi.getSubmissions(id)
      ]);
      const assignData = assignmentRes.data?.data;
      const subs = submissionsRes.data?.data || [];
      setAssignment(assignData);
      setSubmissions(subs);
      const initialForms = {};
      subs.forEach(s => {
        initialForms[s._id] = {
          grade: s.grade !== null && s.grade !== undefined ? String(s.grade) : '',
          feedback: s.feedback || ''
        };
      });
      setGradeForms(initialForms);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveRowGrade(subId) {
    const form = gradeForms[subId] || { grade: '', feedback: '' };
    const grade = parseFloat(form.grade);
    if (isNaN(grade) || grade < 0 || grade > (assignment?.maxScore || 10)) {
      alert(`Điểm phải từ 0 đến ${assignment?.maxScore || 10}`);
      return;
    }
    setSubmittingId(subId);
    try {
      await submissionApi.grade(subId, { grade, feedback: form.feedback });
      fetchData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleDownload(submission) {
    if (!submission.fileUrl) return alert('Bài nộp này không có file đính kèm');
    try {
      await downloadFile(`/submissions/${submission._id}/download`, submission.fileName || 'submission');
    } catch (err) {
      alert(err.message);
    }
  }

  function getStatusColor(status) {
    if (status === 'graded') return 'bg-emerald-container text-on-emerald-container';
    if (status === 'submitted') return 'bg-primary-container text-on-primary-container';
    if (status === 'late') return 'bg-error-container text-on-error-container';
    return 'bg-surface-container-high text-on-surface-variant';
  }

  function getStatusLabel(status) {
    if (status === 'graded') return 'Đã chấm';
    if (status === 'submitted') return 'Đã nộp';
    if (status === 'late') return 'Nộp muộn';
    return status;
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <Link to="/teacher/courses" className="inline-flex items-center gap-1.5 text-primary hover:underline font-label-md text-label-md mb-2">
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Quay lại lớp học</span>
          </Link>
          <h1 className="font-headline-md text-headline-md text-on-surface">Chấm điểm: {assignment?.title}</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Loại: {assignment?.type === 'quiz' ? 'Trắc nghiệm' : 'File/Text'} • Điểm tối đa: {assignment?.maxScore}</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-error-container text-on-error-container rounded-lg font-body-sm text-body-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px]">error</span>
          {error}
        </div>
      )}

      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead className="bg-surface-container text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5 font-semibold">Sinh viên</th>
                <th className="py-3.5 px-5 font-semibold">MSSV</th>
                <th className="py-3.5 px-5 font-semibold">Thời gian nộp</th>
                <th className="py-3.5 px-5 font-semibold">Trạng thái</th>
                <th className="py-3.5 px-5 font-semibold">Điểm</th>
                <th className="py-3.5 px-5 font-semibold">File</th>
                <th className="py-3.5 px-5 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-on-surface">
              {submissions.map((sub, idx) => (
                <tr key={sub._id || idx} className="hover:bg-surface-container-low/60 transition-colors">
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary-container/10 text-primary-container font-semibold flex items-center justify-center text-xs">
                        {(sub.studentId?.name || 'SV')[0].toUpperCase()}
                      </div>
                      <span className="font-medium text-on-surface">{sub.studentId?.name || 'Sinh viên'}</span>
                    </div>
                  </td>
                  <td className="py-4 px-5 text-on-surface-variant font-mono">{sub.studentId?.userCode || 'N/A'}</td>
                  <td className="py-4 px-5 text-on-surface-variant">
                    {(sub.submittedAt || sub.createdAt) ? new Date(sub.submittedAt || sub.createdAt).toLocaleString('vi-VN') : 'N/A'}
                  </td>
                  <td className="py-4 px-5">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-caption text-caption font-semibold ${sub.grade !== null && sub.grade !== undefined ? 'bg-emerald-container text-on-emerald-container' : getStatusColor(sub.status)}`}>
                      {sub.grade !== null && sub.grade !== undefined ? 'Đã chấm' : getStatusLabel(sub.status)}
                    </span>
                  </td>
                  <td className="py-4 px-5">
                    {sub.grade !== null && sub.grade !== undefined ? (
                      <span className="font-headline-sm text-headline-sm font-bold text-primary">{sub.grade} / {assignment?.maxScore || 10}</span>
                    ) : (
                      <span className="text-on-surface-variant">Chưa chấm</span>
                    )}
                  </td>
                  <td className="py-4 px-5">
                    {sub.fileUrl ? (
                      <button onClick={() => handleDownload(sub)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-sm text-label-sm font-medium transition-all">
                        <span className="material-symbols-outlined text-[16px]">download</span>
                        <span>Tải file</span>
                      </button>
                    ) : (
                      <span className="text-on-surface-variant">Không có file</span>
                    )}
                  </td>
                  <td className="py-4 px-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max={assignment?.maxScore || 10}
                        value={gradeForms[sub._id]?.grade ?? ''}
                        onChange={e => setGradeForms(prev => ({ ...prev, [sub._id]: { ...(prev[sub._id] || {}), grade: e.target.value } }))}
                        className="w-20 h-9 px-2 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface text-center focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                        placeholder="Điểm"
                      />
                      <input
                        type="text"
                        value={gradeForms[sub._id]?.feedback ?? ''}
                        onChange={e => setGradeForms(prev => ({ ...prev, [sub._id]: { ...(prev[sub._id] || {}), feedback: e.target.value } }))}
                        className="w-40 h-9 px-2 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
                        placeholder="Phản hồi (tùy chọn)"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveRowGrade(sub._id)}
                        disabled={submittingId === sub._id}
                        className="px-3 py-1.5 rounded-lg bg-emerald-container text-on-emerald-container font-label-sm text-label-sm font-semibold hover:opacity-90 transition-all disabled:opacity-50"
                      >
                        {submittingId === sub._id ? 'Đang lưu...' : 'Lưu điểm'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {submissions.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-on-surface-variant">Chưa có bài nộp nào</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}