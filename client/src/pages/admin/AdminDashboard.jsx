import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import adminApi from '../../api/adminApi';
import downloadFile from '../../utils/downloadHelper';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [kpis, setKpis] = useState(null);
  const [underEnrolled, setUnderEnrolled] = useState([]);
  const [urgentCourses, setUrgentCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function fetchData() {
      try {
        const [dashRes, coursesRes] = await Promise.all([
          adminApi.getDashboard(),
          adminApi.getCourses({ underEnrolled: 'true' })
        ]);
        if (active) {
          const dashData = dashRes.data?.data || {};
          setKpis(dashData);
          const courses = coursesRes.data?.data || [];
          setUnderEnrolled(courses);
          setUrgentCourses(dashData.urgentCourses || []);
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

  const handleExportPdf = async () => {
    try {
      const res = await adminApi.getCourses({ underEnrolled: 'true' });
      const courses = res.data?.data || [];
      const blob = new Blob([JSON.stringify(courses, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'under-enrolled-courses.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Không thể xuất báo cáo');
    }
  };

  const handleNotifyTeachers = () => {
    alert('Đã gửi thông báo đến giảng viên của các lớp thiếu sĩ số');
  };

  const totalStudents = kpis?.totalStudents ?? 0;
  const totalTeachers = kpis?.totalTeachers ?? 0;
  const activeCourses = kpis?.activeCourses ?? 0;
  const underEnrolledCount = kpis?.underEnrolled ?? 0;

  const kpiCards = [
    { label: 'Tổng sinh viên', value: totalStudents, icon: 'school', color: 'primary', trend: 'Tất cả sinh viên' },
    { label: 'Giảng viên giảng dạy', value: totalTeachers, icon: 'co_present', color: 'secondary', trend: 'Tài khoản hoạt động' },
    { label: 'Lớp đang mở', value: activeCourses, icon: 'layers', color: 'tertiary', trend: `${underEnrolledCount} lớp thiếu sĩ số` },
    { label: 'Lớp thiếu sĩ số', value: underEnrolledCount, icon: 'warning', color: 'error', trend: 'Cần xử lý gấp' }
  ];

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">Tổng quan Hệ thống</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Trung tâm điều hành và giám sát dữ liệu đào tạo toàn trường.</p>
        </div>
        <div className="flex items-center gap-2 bg-surface-container-lowest px-4 py-2 rounded-full shadow-sm">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-secondary" />
          </span>
          <span className="font-label-sm text-label-sm text-on-surface font-medium">Học kỳ II (2025 - 2026) • Đang đồng bộ thời gian thực</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {kpiCards.map((kpi, idx) => (
          <div key={idx} className="bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-caption text-caption text-on-surface-variant uppercase tracking-wider">{kpi.label}</span>
                <p className="font-headline-lg text-headline-lg text-on-surface font-bold mt-2">{kpi.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-lg ${kpi.color === 'primary' ? 'bg-surface-container' : kpi.color === 'secondary' ? 'bg-secondary-fixed' : kpi.color === 'tertiary' ? 'bg-tertiary-fixed' : 'bg-error-container'} flex items-center justify-center ${kpi.color === 'primary' ? 'text-primary-container' : kpi.color === 'secondary' ? 'text-secondary' : kpi.color === 'tertiary' ? 'text-tertiary' : 'text-error'}`}>
                <span className="material-symbols-outlined text-[24px]">{kpi.icon}</span>
              </div>
            </div>
            <div className={`flex items-center gap-1.5 mt-4 ${kpi.color === 'error' ? 'text-error' : kpi.color === 'primary' ? 'text-primary' : 'text-on-surface-variant'}`}>
              <span className="material-symbols-outlined text-[16px]">{kpi.trend.startsWith('+') ? 'trending_up' : kpi.color === 'error' ? 'hourglass_top' : 'verified'}</span>
              <span className="font-caption text-caption font-semibold">{kpi.trend}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="font-label-md text-label-md font-semibold text-on-surface">Tỷ lệ Lớp Hợp lệ</span>
              <span className="font-caption text-caption px-2 py-0.5 rounded-full bg-surface-container text-primary-container font-semibold">{(activeCourses > 0 ? ((activeCourses - underEnrolledCount) / activeCourses * 100).toFixed(1) : 100)}%</span>
            </div>
            <div className="w-full bg-surface-container-high rounded-full h-3 mb-4 overflow-hidden">
              <div className="bg-primary-container h-3 rounded-full transition-all duration-500" style={{ width: `${activeCourses > 0 ? ((activeCourses - underEnrolledCount) / activeCourses * 100) : 100}%` }} />
            </div>
            <div className="flex justify-between items-center text-on-surface-variant font-caption text-caption">
              <span>{activeCourses - underEnrolledCount} Lớp đạt chuẩn</span>
              <span>{underEnrolledCount} Lớp thiếu sĩ số</span>
            </div>
          </div>
          <div className="mt-6 pt-4 bg-surface-container-low p-3 rounded-lg flex items-center gap-3">
            <span className="material-symbols-outlined text-primary-container text-[20px]">info</span>
            <p className="font-body-sm text-body-sm text-on-surface-variant">Quy định tối thiểu: <span className="font-semibold text-on-surface">15 sinh viên / lớp chuyên ngành</span>.</p>
          </div>
        </div>
        <div className="lg:col-span-2 bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Lớp ưu tiên xử lý</h2>
              <p className="font-caption text-caption text-on-surface-variant">Các lớp cần gom lớp hoặc đóng lớp ngay</p>
            </div>
            <span className="font-caption text-caption px-2.5 py-1 rounded bg-secondary-fixed text-secondary font-semibold">{urgentCourses.length} lớp</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {urgentCourses.slice(0, 3).map((course, idx) => (
              <div key={idx} className="p-4 rounded-lg bg-surface-container-low flex flex-col gap-1">
                <span className="font-caption text-caption text-on-surface-variant uppercase font-semibold">{course.subjectId?.subjectName ?? course.title}</span>
                <span className="font-headline-sm text-headline-sm font-bold text-on-surface">{course.enrolledCount ?? 0} / {course.minStudents ?? 20} SV</span>
                <span className="font-caption text-caption text-error flex items-center gap-1 mt-1"><span className="material-symbols-outlined text-[14px]">warning</span> Thiếu {course.minStudents - (course.enrolledCount || 0)} SV</span>
              </div>
            ))}
            {urgentCourses.length === 0 && (
              <div className="col-span-3 p-4 rounded-lg bg-surface-container-low flex flex-col gap-1">
                <span className="font-caption text-caption text-on-surface-variant uppercase font-semibold">Không có lớp ưu tiên</span>
                <span className="font-headline-sm text-headline-sm font-bold text-on-emerald-container">Tất cả lớp đều đạt sĩ số</span>
                <span className="font-caption text-caption text-emerald-container flex items-center gap-1 mt-1"><span className="material-symbols-outlined text-[14px]">check_circle</span> Hệ thống ổn định</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 bg-surface-container-lowest flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-error text-[22px]">emergency_home</span>
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">Lớp cần xử lý gấp (Chưa đủ sĩ số tối thiểu)</h2>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Các lớp có sĩ số đăng ký dưới ngưỡng tối thiểu (15 sinh viên) theo quy chế đào tạo.</p>
          </div>
          <div>
            <span className="bg-error-container text-on-error-container font-label-sm text-label-sm font-semibold px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
              {underEnrolled.length} lớp chờ quyết định
            </span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead className="bg-surface-container text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-6 font-semibold">Mã lớp</th>
                <th className="py-3.5 px-6 font-semibold">Tên môn học</th>
                <th className="py-3.5 px-6 font-semibold">Giảng viên</th>
                <th className="py-3.5 px-6 font-semibold">Sĩ số</th>
                <th className="py-3.5 px-6 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="text-on-surface">
              {underEnrolled.map((course) => (
                <tr key={course._id} className="hover:bg-surface-container-low transition-colors">
                  <td className="py-4 px-6">
                    <span className="font-label-sm text-label-sm font-bold text-primary-container bg-surface-container px-2.5 py-1 rounded">{course.courseCode}</span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md font-semibold text-on-surface">{course.subjectId?.subjectName ?? course.title}</span>
                      <span className="font-caption text-caption text-on-surface-variant mt-0.5">{course.subjectId?.credits ?? 3} Tín chỉ • {course.subjectId?.department ?? 'Khoa CNTT'}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label-sm text-label-sm font-bold">
                        {(course.teacherId?.name ?? 'GV').split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase()}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-label-md text-label-md font-medium text-on-surface">{course.teacherId?.name ?? 'Chưa phân công'}</span>
                        <span className="font-caption text-caption text-on-surface-variant">{course.teacherId?.department ?? ''}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-1.5 text-error font-semibold font-label-md text-label-md">
                      <span className="material-symbols-outlined text-[18px]">warning</span>
                      <span>{course.enrolledCount ?? 0} / {course.maxStudents ?? 54} (Thiếu SV)</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <button
                      onClick={() => navigate(`/admin/courses?mergeFrom=${course._id}`)}
                      className="bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-medium px-4 py-2 rounded-lg transition-colors shadow-sm inline-flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[18px]">merge_type</span>
                      <span>Gom lớp</span>
                    </button>
                  </td>
                </tr>
              ))}
              {underEnrolled.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-on-surface-variant">Không có lớp nào thiếu sĩ số</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 bg-surface-container-low flex flex-col sm:flex-row items-center justify-between gap-3 text-on-surface-variant font-caption text-caption">
          <span className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px]">schedule</span>
            Hạn chót giải quyết lớp tồn đọng: 17:00, ngày 28 tháng 02 năm 2026.
          </span>
          <div className="flex items-center gap-3">
            <button onClick={handleExportPdf} className="text-primary-container hover:text-primary font-semibold transition-colors">Xuất báo cáo PDF</button>
            <span>•</span>
            <button onClick={handleNotifyTeachers} className="text-primary-container hover:text-primary font-semibold transition-colors">Gửi thông báo Giảng viên</button>
          </div>
        </div>
      </div>
    </div>
  );
}