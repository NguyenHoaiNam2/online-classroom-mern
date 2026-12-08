import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import assignmentApi from '../../api/assignmentApi';
import submissionApi from '../../api/submissionApi';
import downloadFile from '../../utils/downloadHelper';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function StudentAssignmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState(null);
  const [mySubmission, setMySubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [activeStep, setActiveStep] = useState('submit'); // submit, quiz, result
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizResult, setQuizResult] = useState(null);
  const [fileData, setFileData] = useState({ file: null, textContent: '' });

  useEffect(() => {
    fetchData();
  }, [id]);

  async function fetchData() {
    setLoading(true);
    try {
      const res = await assignmentApi.getDetail(id);
      const data = res.data?.data;
      setAssignment(data);
      setMySubmission(data?.mySubmission || null);
      
      // If already submitted quiz, show result
      if (data?.type === 'quiz' && data?.mySubmission?.answers) {
        setActiveStep('result');
        // Calculate score from correctIndex
        let score = 0;
        data.questions?.forEach((q, idx) => {
          if (data.mySubmission.answers[idx] === q.correctIndex) score++;
        });
        setQuizResult({ score, maxScore: data.maxScore, total: data.questions?.length });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleFileChange(e) {
    setFileData(prev => ({ ...prev, file: e.target.files[0] }));
  }

  function handleTextChange(e) {
    setFileData(prev => ({ ...prev, textContent: e.target.value }));
  }

  function handleQuizAnswerChange(qIndex, answer) {
    setQuizAnswers(prev => ({ ...prev, [qIndex]: answer }));
  }

  async function handleSubmitFileText(e) {
    e.preventDefault();
    if (!fileData.file && !fileData.textContent.trim()) {
      return alert('Vui lòng chọn file hoặc nhập nội dung bài làm');
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('assignmentId', id);
      if (fileData.file) formData.append('file', fileData.file);
      if (fileData.textContent.trim()) formData.append('textContent', fileData.textContent.trim());
      await submissionApi.create(formData);
      fetchData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitQuiz(e) {
    e.preventDefault();
    const answeredCount = Object.keys(quizAnswers).length;
    if (answeredCount < (assignment?.questions?.length || 0)) {
      if (!window.confirm(`Bạn mới trả lời ${answeredCount}/${assignment.questions.length} câu. Tiếp tục nộp?`)) return;
    }
    setSubmitting(true);
    try {
      await submissionApi.create({
        assignmentId: id,
        answers: assignment.questions.map((_, idx) => quizAnswers[idx] ?? -1)
      });
      fetchData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleResubmit() {
    if (assignment?.type === 'file_text' && mySubmission?.grade === null) {
      setActiveStep('submit');
      setFileData({ file: null, textContent: '' });
    }
  }

  if (loading) return <LoadingSpinner />;

  const isSubmitted = !!mySubmission;
  const isGraded = mySubmission?.grade !== null && mySubmission?.grade !== undefined;
  const isLate = assignment?.dueDate && new Date(assignment.dueDate) < new Date() && !isSubmitted;
  const canResubmit = assignment?.type === 'file_text' && isSubmitted && mySubmission?.grade === null;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Navigation */}
      <div className="flex items-center justify-between mb-6">
        <Link to={`/student/courses/${assignment?.courseId?._id || assignment?.courseId}`} className="inline-flex items-center gap-2 text-primary hover:underline font-label-md text-label-md">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          <span>Quay lại lớp {assignment?.courseId?.courseCode}</span>
        </Link>
        {assignment?.dueDate && (
          <div className="flex items-center gap-2 font-caption text-caption text-on-surface-variant">
            <span className="material-symbols-outlined text-[16px] text-primary">schedule</span>
            <span>Hạn nộp: <strong className="font-semibold text-on-surface">{new Date(assignment.dueDate).toLocaleString('vi-VN')}</strong></span>
            {isLate && <span className="text-error font-bold">(ĐÃ QUÁ HẠN)</span>}
          </div>
        )}
      </div>

      {/* Assignment Header */}
      <section className="bg-surface-container-lowest rounded-xl shadow-sm p-6 mb-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-primary/5 via-tertiary/5 to-transparent rounded-bl-full pointer-events-none" />
        <div className="flex flex-wrap items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center px-3 py-1 rounded-full font-label-sm text-label-sm uppercase tracking-wider ${assignment?.type === 'quiz' ? 'bg-tertiary-fixed text-on-tertiary-fixed-variant' : 'bg-primary-fixed text-on-primary-fixed'}`}>
              {assignment?.type === 'quiz' ? 'Trắc nghiệm' : 'File/Text'}
            </span>
            {isGraded && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-container text-on-emerald-container font-label-sm text-label-sm">
                <span className="w-2 h-2 rounded-full bg-emerald animate-pulse" />
                <span>Đã chấm</span>
              </span>
            )}
            {isSubmitted && !isGraded && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <span>Đã nộp - Chờ chấm</span>
              </span>
            )}
            {!isSubmitted && isLate && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-error-container text-on-error-container font-label-sm text-label-sm">
                <span className="w-2 h-2 rounded-full bg-error" />
                <span>Quá hạn</span>
              </span>
            )}
            {!isSubmitted && !isLate && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-container text-on-emerald-container font-label-sm text-label-sm">
                <span className="w-2 h-2 rounded-full bg-emerald" />
                <span>Đang mở</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 bg-surface-container-low px-3 py-1.5 rounded-lg">
            <span className="font-label-sm text-label-sm text-on-surface-variant">Điểm tối đa: <strong className="text-primary">{assignment?.maxScore}</strong></span>
            {assignment?.type === 'quiz' && <span className="font-label-sm text-label-sm text-on-surface-variant">• {assignment?.questions?.length || 0} câu</span>}
          </div>
        </div>
        <div className="flex flex-col gap-1 relative z-10 mt-4">
          <h1 className="font-headline-lg text-headline-lg text-on-surface">{assignment?.title}</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant flex flex-wrap items-center gap-x-3 gap-y-1">
            {assignment?.description && <span>{assignment.description}</span>}
            {assignment?.dueDate && <span>Hạn nộp: {new Date(assignment.dueDate).toLocaleString('vi-VN')}</span>}
            {assignment?.allowLateSubmission && <span className="text-amber font-medium">Cho phép nộp muộn</span>}
          </p>
        </div>
      </section>

      {error && (
        <div className="mb-6 p-4 bg-error-container text-on-error-container rounded-lg font-body-sm text-body-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px]">error</span>
          {error}
        </div>
      )}

      {/* Content based on state */}
      {activeStep === 'result' && quizResult && (
        <div className="bg-surface-container-lowest rounded-xl shadow-sm p-6 mb-6">
          <div className="text-center mb-6">
            <div className="w-24 h-24 rounded-full bg-emerald-container/30 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-[48px] text-emerald">emoji_events</span>
            </div>
            <h2 className="font-headline-lg text-headline-lg text-on-surface">Kết quả bài kiểm tra</h2>
            <p className="font-body-md text-body-md text-on-surface-variant mt-2">Bạn đã hoàn thành bài trắc nghiệm</p>
          </div>
          <div className="bg-surface-container-low rounded-xl p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div className="p-4 bg-emerald-container/20 rounded-xl">
                <div className="font-headline-xl text-headline-xl text-emerald font-bold">{quizResult.score}</div>
                <div className="font-body-sm text-body-sm text-on-surface-variant">Câu đúng</div>
              </div>
              <div className="p-4 bg-surface-container rounded-xl">
                <div className="font-headline-xl text-headline-xl text-on-surface font-bold">{quizResult.total - quizResult.score}</div>
                <div className="font-body-sm text-body-sm text-on-surface-variant">Câu sai</div>
              </div>
              <div className="p-4 bg-primary-container/20 rounded-xl">
                <div className="font-headline-xl text-headline-xl text-primary font-bold">{mySubmission?.grade ?? quizResult.score} / {assignment?.maxScore ?? 10}</div>
                <div className="font-body-sm text-body-sm text-on-surface-variant">Điểm số</div>
              </div>
            </div>
            <div className="w-full h-3 bg-surface-container rounded-full overflow-hidden mt-4">
              <div className="h-full bg-emerald rounded-full transition-all duration-700" style={{ width: `${(quizResult.score / quizResult.total) * 100}%` }} />
            </div>
            <p className="font-caption text-caption text-on-surface-variant text-center mt-2">Đạt {(quizResult.score / quizResult.total * 100).toFixed(0)}% câu hỏi</p>
          </div>
          <div className="space-y-4">
            {assignment?.questions?.map((q, idx) => {
              const userAnswer = mySubmission?.answers?.[idx];
              const isCorrect = userAnswer === q.correctIndex;
              return (
                <div key={idx} className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/20">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface flex-1">Câu {idx + 1}: {q.questionText ?? q.text}</h3>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-caption text-caption font-semibold shrink-0 ${isCorrect ? 'bg-emerald-container text-on-emerald-container' : 'bg-error-container text-on-error-container'}`}>
                      {isCorrect ? 'Đúng' : 'Sai'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    {q.options?.map((opt, oIdx) => (
                      <div key={oIdx} className={`flex items-center gap-2 p-2 rounded-lg ${oIdx === q.correctIndex ? 'bg-emerald-50 border border-emerald-500 text-emerald-900' : oIdx === userAnswer && !isCorrect ? 'bg-rose-50 border border-rose-500 text-rose-900' : 'bg-surface-container'}`}>
                        <span className="font-semibold w-6">{String.fromCharCode(65 + oIdx)}.</span>
                        <span className="flex-1">{opt}</span>
                        {oIdx === q.correctIndex && <span className="material-symbols-outlined text-emerald text-[18px]">check_circle</span>}
                        {oIdx === userAnswer && !isCorrect && <span className="material-symbols-outlined text-error text-[18px]">cancel</span>}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-center mt-6">
            <Link to={`/student/courses/${assignment?.courseId?._id || assignment?.courseId}`} className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md font-semibold shadow-sm hover:opacity-90 active:scale-[0.98] transition-all">
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
              <span>Quay lại lớp học</span>
            </Link>
          </div>
        </div>
      )}

      {activeStep === 'submit' && assignment?.type === 'file_text' && !isGraded && (
        <div className="bg-surface-container-lowest rounded-xl shadow-sm p-6">
          <form onSubmit={handleSubmitFileText} className="space-y-6">
            <div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-4">Nộp bài tập (File hoặc Văn bản)</h3>
              <div className="space-y-4">
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">File đính kèm (PDF, DOC, ZIP... tối đa 20MB)</label>
                  <input type="file" onChange={handleFileChange} className="w-full h-11 px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                  <p className="font-caption text-caption text-on-surface-variant mt-1">Chấp nhận: .pdf, .doc, .docx, .zip, .rar, .txt, .md</p>
                </div>
                <div>
                  <label className="block font-label-sm text-label-sm font-medium text-on-surface mb-1">Hoặc nhập nội dung trực tiếp</label>
                  <textarea value={fileData.textContent} onChange={handleTextChange} rows={8} placeholder="Nhập nội dung bài làm tại đây..." className="w-full px-3 bg-surface border border-outline-variant/40 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" />
                </div>
              </div>
            </div>
            {isSubmitted && mySubmission && (
              <div className="bg-primary-container/10 border border-primary-container/30 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary text-[24px]">info</span>
                  <div>
                    <p className="font-label-md text-label-md font-semibold text-primary">Đã nộp trước đó</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">Nộp lúc: {new Date(mySubmission.createdAt).toLocaleString('vi-VN')}</p>
                    {mySubmission.fileName && <p className="font-body-sm text-body-sm text-on-surface-variant">File: {mySubmission.fileName}</p>}
                  </div>
                </div>
                {canResubmit && (
                  <p className="font-body-sm text-body-sm text-amber mt-2">Bạn có thể nộp lại vì bài chưa được chấm điểm (grade === null).</p>
                )}
              </div>
            )}
            <div className="flex justify-end gap-3 pt-4 border-t border-outline-variant/30">
              <Link to={`/student/courses/${assignment?.courseId?._id || assignment?.courseId}`} className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors">
                Hủy
              </Link>
              <button type="submit" disabled={submitting || (!fileData.file && !fileData.textContent.trim())} className="px-6 py-2.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all disabled:opacity-50 flex items-center gap-2">
                {submitting ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-[20px]">sync</span>
                    <span>Đang nộp...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[20px]">upload_file</span>
                    <span>{canResubmit ? 'Nộp lại bài' : 'Nộp bài tập'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeStep === 'submit' && assignment?.type === 'quiz' && !isSubmitted && (
        <div className="bg-surface-container-lowest rounded-xl shadow-sm p-6">
          <form onSubmit={handleSubmitQuiz} className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Làm bài trắc nghiệm ({Object.keys(quizAnswers).length}/{assignment?.questions?.length || 0})</h3>
                <div className="flex items-center gap-3 bg-surface-container-low px-3 py-1.5 rounded-lg">
                  <span className="font-label-sm text-label-sm text-on-surface-variant" id="progress-text">Đã chọn: <strong className="text-primary">{Object.keys(quizAnswers).length}/{assignment?.questions?.length || 0}</strong> câu</span>
                  <div className="w-20 h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all duration-300" id="progress-bar" style={{ width: `${(Object.keys(quizAnswers).length / (assignment?.questions?.length || 1)) * 100}%` }} />
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                {assignment?.questions?.map((q, idx) => (
                  <div key={idx} className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/20">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface mb-4">Câu {idx + 1}: {q.questionText ?? q.text}</h3>
                    <div className="space-y-2" role="radiogroup" aria-label={`Câu ${idx + 1}`}>
                      {q.options?.map((opt, oIdx) => (
                        <label key={oIdx} className={`flex items-center gap-3 p-4 rounded-lg cursor-pointer transition-all ${quizAnswers[idx] === oIdx ? 'bg-primary-fixed/60 border border-primary' : 'bg-surface-container-lowest hover:bg-surface-container'}`}>
                          <input
                            type="radio"
                            name={`q${idx}`}
                            value={oIdx}
                            checked={quizAnswers[idx] === oIdx}
                            onChange={() => handleQuizAnswerChange(idx, oIdx)}
                            className="w-5 h-5 text-primary-container focus:ring-primary-container"
                          />
                          <span className="font-body-md text-body-md text-on-surface flex items-center gap-1.5">
                            <span className="font-semibold">{String.fromCharCode(65 + oIdx)}.</span>
                            <span>{opt}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-outline-variant/30">
              <Link to={`/student/courses/${assignment?.courseId?._id || assignment?.courseId}`} className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors">
                Hủy
              </Link>
              <button type="submit" disabled={submitting} className="px-6 py-2.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all disabled:opacity-50 flex items-center gap-2">
                {submitting ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-[20px]">sync</span>
                    <span>Đang nộp...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[20px]">send</span>
                    <span>Nộp bài trắc nghiệm</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {isSubmitted && !isGraded && assignment?.type === 'file_text' && !canResubmit && activeStep === 'submit' && (
        <div className="bg-surface-container-lowest rounded-xl shadow-sm p-6 text-center">
          <div className="w-20 h-20 rounded-full bg-primary-container/20 flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-[48px] text-primary">hourglass_top</span>
          </div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">Đang chờ chấm điểm</h2>
          <p className="font-body-md text-body-md text-on-surface-variant mb-6">Bài làm của bạn đã được nộp. Giảng viên sẽ chấm điểm sớm nhất có thể.</p>
          <div className="bg-surface-container-low rounded-xl p-4 inline-block">
            <p className="font-label-md text-label-md text-on-surface mb-1">Nộp lúc: {new Date(mySubmission.createdAt).toLocaleString('vi-VN')}</p>
            {mySubmission.fileName && <p className="font-body-sm text-body-sm text-on-surface-variant">File: {mySubmission.fileName}</p>}
          </div>
          <div className="flex justify-center gap-3 mt-6">
            <Link to={`/student/courses/${assignment?.courseId?._id || assignment?.courseId}`} className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md font-semibold shadow-sm">
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
              <span>Quay lại lớp học</span>
            </Link>
          </div>
        </div>
      )}

      {isGraded && activeStep === 'submit' && (
        <div className="bg-surface-container-lowest rounded-xl shadow-sm p-6">
          <div className="text-center mb-6">
            <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4 ${mySubmission.grade >= (assignment.maxScore * 0.5) ? 'bg-emerald-container/30' : 'bg-error-container/30'}`}>
              <span className={`material-symbols-outlined text-[48px] ${mySubmission.grade >= (assignment.maxScore * 0.5) ? 'text-emerald' : 'text-error'}`}>
                {mySubmission.grade >= (assignment.maxScore * 0.5) ? 'grade' : 'grade'}
              </span>
            </div>
            <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">Kết quả chấm điểm</h2>
            <p className="font-body-md text-body-md text-on-surface-variant">Giảng viên đã chấm bài làm của bạn</p>
          </div>
          <div className="bg-surface-container-low rounded-xl p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div className="p-4 bg-emerald-container/20 rounded-xl">
                <div className="font-headline-xl text-headline-xl text-emerald font-bold">{mySubmission.grade} / {assignment.maxScore}</div>
                <div className="font-body-sm text-body-sm text-on-surface-variant">Điểm đạt được</div>
              </div>
              <div className="p-4 bg-surface-container rounded-xl">
                <div className="font-headline-xl text-headline-xl text-on-surface font-bold">{assignment.maxScore}</div>
                <div className="font-body-sm text-body-sm text-on-surface-variant">Điểm tối đa</div>
              </div>
              <div className="p-4 bg-primary-container/20 rounded-xl">
                <div className="font-headline-xl text-headline-xl text-primary font-bold">{((mySubmission.grade / assignment.maxScore) * 100).toFixed(1)}%</div>
                <div className="font-body-sm text-body-sm text-on-surface-variant">Tỷ lệ</div>
              </div>
            </div>
            <div className="w-full h-3 bg-surface-container rounded-full overflow-hidden mt-4">
              <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: `${(mySubmission.grade / assignment.maxScore) * 100}%` }} />
            </div>
          </div>
          {mySubmission.feedback && (
            <div className="bg-amber-container/20 border border-amber/30 rounded-xl p-4 mb-6">
              <div className="flex items-center gap-2 mb-2">
                <span className="material-symbols-outlined text-amber text-[22px]">feedback</span>
                <span className="font-label-md text-label-md font-semibold text-amber">Phản hồi từ giảng viên</span>
              </div>
              <p className="font-body-md text-body-md text-on-surface">{mySubmission.feedback}</p>
            </div>
          )}
          {mySubmission.fileUrl && (
            <div className="mb-6">
              <button onClick={() => downloadFile(`/submissions/${mySubmission._id}/download`, mySubmission.fileName || 'submission')} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-all">
                <span className="material-symbols-outlined text-[18px]">download</span>
                <span>Tải file bài nộp</span>
              </button>
            </div>
          )}
          <div className="flex justify-center gap-3">
            <Link to={`/student/courses/${assignment?.courseId?._id || assignment?.courseId}`} className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md font-semibold shadow-sm hover:opacity-90 active:scale-[0.98] transition-all">
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
              <span>Quay lại lớp học</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}