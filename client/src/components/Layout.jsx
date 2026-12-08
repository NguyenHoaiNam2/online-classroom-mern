import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import ChangePasswordModal from './ChangePasswordModal';
import ProfileModal from './ProfileModal';

const ROLE_CONFIG = {
  admin: {
    subtitle: 'CỔNG QUẢN TRỊ',
    sectionLabel: 'Danh mục quản trị',
    searchPlaceholder: 'Tìm kiếm khóa học, giảng viên...',
    searchTarget: '/admin/courses',
    navItems: [
      { to: '/admin/dashboard', label: 'Tổng quan', icon: 'grid_view' },
      { to: '/admin/users', label: 'Quản lý Người dùng', icon: 'group' },
      { to: '/admin/subjects', label: 'Danh mục Môn học', icon: 'menu_book' },
      { to: '/admin/courses', label: 'Quản lý Khóa học', icon: 'school' }
    ]
  },
  teacher: {
    subtitle: 'CỔNG GIẢNG VIÊN',
    sectionLabel: 'Danh mục giảng dạy',
    searchPlaceholder: 'Tìm kiếm lớp học, sinh viên...',
    searchTarget: '/teacher/courses',
    navItems: [
      { to: '/teacher/dashboard', label: 'Tổng quan', icon: 'grid_view' },
      { to: '/teacher/open-course', label: 'Mở lớp học', icon: 'add_circle' },
      { to: '/teacher/courses', label: 'Lớp học của tôi', icon: 'menu_book' },
      { to: '/teacher/schedule', label: 'Lịch giảng dạy', icon: 'calendar_today' }
    ]
  },
  student: {
    subtitle: 'CỔNG SINH VIÊN',
    sectionLabel: 'Danh mục học tập',
    searchPlaceholder: 'Tìm kiếm bài học, tài liệu...',
    searchTarget: '/student/register-courses',
    navItems: [
      { to: '/student/dashboard', label: 'Tổng quan', icon: 'grid_view' },
      { to: '/student/register-courses', label: 'Đăng ký lớp học', icon: 'app_registration' },
      { to: '/student/courses', label: 'Lớp học của tôi', icon: 'menu_book' },
      { to: '/student/schedule', label: 'Thời khóa biểu', icon: 'calendar_today' }
    ]
  }
};

function getUserInitials(user) {
  const source = user?.name || user?.email || 'U';
  const parts = source.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState([]);

  const bellRef = useRef(null);
  const userMenuRef = useRef(null);

  const roleConfig = ROLE_CONFIG[user?.role] || ROLE_CONFIG.student;
  const isAuthenticated = !!user?.role;

  useEffect(() => {
    function handleClickOutside(e) {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setBellOpen(false);
        setUserMenuOpen(false);
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchNotifications() {
      if (!user?.role) return;
      try {
        if (user.role === 'student') {
          const res = await axiosClient.get('/enrollments/my-courses');
          const list = Array.isArray(res.data?.data) ? res.data.data : [];
          const items = list.flatMap((entry) => {
            const course = entry.courseId || entry.course || entry;
            const anns = Array.isArray(course?.announcements) ? course.announcements : [];
            return anns.map((ann) => ({
              id: `${course._id}-${ann._id || ann.createdAt}`,
              title: `${course.courseCode || 'Lớp học'}: ${ann.content}`,
              time: ann.createdAt,
              to: `/student/courses/${course._id}`
            }));
          });
          if (active) {
            items.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
            setNotifications(items.slice(0, 6));
          }
        } else if (user.role === 'teacher') {
          const res = await axiosClient.get('/courses/my-teaching');
          const list = Array.isArray(res.data?.data) ? res.data.data : [];
          const items = list.flatMap((course) => {
            const anns = Array.isArray(course?.announcements) ? course.announcements : [];
            return anns.map((ann) => ({
              id: `${course._id}-${ann._id || ann.createdAt}`,
              title: `${course.courseCode || 'Lớp dạy'}: ${ann.content}`,
              time: ann.createdAt,
              to: `/teacher/courses/${course._id}`
            }));
          });
          if (active) {
            items.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
            setNotifications(items.slice(0, 6));
          }
        } else if (user.role === 'admin') {
          const res = await axiosClient.get('/admin/dashboard');
          const underEnrolled = res.data?.data?.underEnrolledCourses;
          const items = Array.isArray(underEnrolled)
            ? underEnrolled.slice(0, 6).map((course) => ({
                id: course._id,
                title: `Lớp ${course.courseCode} thiếu sĩ số (${course.enrolledCount ?? 0}/${course.maxStudents ?? 54})`,
                time: course.createdAt,
                to: '/admin/courses'
              }))
            : [];
          if (active) {
            setNotifications(items);
          }
        }
      } catch {
        // Endpoints from M3 may not be mounted yet during M4; fail gracefully
        if (active) setNotifications([]);
      }
    }

    fetchNotifications();
    return () => {
      active = false;
    };
  }, [user?.role]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      navigate(roleConfig.searchTarget);
      return;
    }
    navigate(`${roleConfig.searchTarget}?search=${encodeURIComponent(trimmed)}`);
  };

  const handleLogout = () => {
    setUserMenuOpen(false);
    logout({ redirect: true });
  };

  const displayLabel = user?.userCode
    ? `${user.userCode} - ${user.name}`
    : user?.name || user?.email || 'Tài khoản';

  return (
    <div className={`min-h-screen ${isAuthenticated ? 'bg-slate-100' : 'bg-surface-container-low'} text-on-surface flex flex-col`}>
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-40 bg-on-surface/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      ) : null}

      {/* Tier-2 White Fixed Sidebar (NO bottom-left Settings link) */}
      <aside
        className={`fixed left-0 top-0 h-screen w-64 bg-white border-r border-outline-variant/30 z-50 flex flex-col shadow-[0_1px_8px_rgba(0,0,0,0.02)] transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-space-lg flex items-center justify-between border-b border-outline-variant/30 shrink-0">
          <Link
            to={`/${user?.role || 'student'}/dashboard`}
            className="flex items-center gap-space-sm min-w-0"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div className="w-10 h-10 rounded-lg bg-surface-container-low flex items-center justify-center text-primary-container shrink-0 shadow-sm">
              <span className="material-symbols-outlined text-[24px]">school</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-label-sm text-label-sm font-bold tracking-tight text-primary uppercase truncate">
                HỌC TRỰC TUYẾN
              </span>
              <span className="font-caption text-caption uppercase text-on-surface-variant tracking-wider font-semibold truncate">
                {roleConfig.subtitle}
              </span>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Đóng thanh điều hướng"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-space-md px-3">
          <p className="font-caption text-caption uppercase font-semibold text-outline px-3 mb-2 tracking-wider">
            {roleConfig.sectionLabel}
          </p>
          <nav className="flex flex-col space-y-1" aria-label="Điều hướng chính">
            {roleConfig.navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg font-label-md text-label-md transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                  }`
                }
              >
                <span className="material-symbols-outlined text-[20px] shrink-0">
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="lg:pl-64 flex flex-col min-h-screen flex-1">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-outline-variant/30 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shadow-[0_1px_4px_rgba(0,0,0,0.02)]">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              aria-label="Mở menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[22px]">menu</span>
            </button>
            <form onSubmit={handleSearchSubmit} className="relative w-full">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px] pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={roleConfig.searchPlaceholder}
                className="w-full h-10 bg-surface border border-outline-variant/40 rounded-lg pl-10 pr-4 font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20 transition-all"
              />
            </form>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {/* Bell Notification Dropdown */}
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                aria-label="Thông báo"
                aria-expanded={bellOpen}
                onClick={() => {
                  setBellOpen((prev) => !prev);
                  setUserMenuOpen(false);
                }}
                className="relative w-10 h-10 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[22px]">notifications</span>
                {notifications.length > 0 ? (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary-container ring-2 ring-surface-container-lowest" />
                ) : null}
              </button>

              {bellOpen ? (
                <div className="absolute right-0 mt-2 w-80 bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-outline-variant/30 flex items-center justify-between bg-surface-container-low/50">
                    <span className="font-label-md text-label-md font-semibold text-on-surface">
                      Thông báo mới
                    </span>
                    <span className="font-caption text-caption text-primary-container font-semibold">
                      {notifications.length} mục
                    </span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-outline-variant/20">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-center">
                        <span className="material-symbols-outlined text-outline text-[28px] mb-1">
                          notifications_none
                        </span>
                        <p className="font-body-sm text-body-sm text-on-surface-variant">
                          Chưa có thông báo mới
                        </p>
                      </div>
                    ) : (
                      notifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setBellOpen(false);
                            navigate(item.to);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-surface-container-low transition-colors flex items-start gap-2.5"
                        >
                          <span className="material-symbols-outlined text-primary-container text-[18px] mt-0.5 shrink-0">
                            campaign
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-body-sm text-body-sm text-on-surface line-clamp-2">
                              {item.title}
                            </p>
                            {item.time ? (
                              <span className="font-caption text-caption text-outline">
                                {new Date(item.time).toLocaleString('vi-VN')}
                              </span>
                            ) : null}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="hidden sm:block h-6 w-px bg-outline-variant/40" />

            {/* User Dropdown */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                aria-expanded={userMenuOpen}
                onClick={() => {
                  setUserMenuOpen((prev) => !prev);
                  setBellOpen(false);
                }}
                className="flex items-center gap-2.5 p-1.5 pr-3 rounded-full bg-surface border border-outline-variant/40 hover:bg-surface-container-high transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-sm text-label-sm font-bold shrink-0">
                  {getUserInitials(user)}
                </div>
                <span className="hidden sm:inline font-label-md text-label-md font-medium text-on-surface max-w-[200px] truncate">
                  {displayLabel}
                </span>
                <span className="material-symbols-outlined text-outline text-[18px]">
                  expand_more
                </span>
              </button>

              {userMenuOpen ? (
                <div className="absolute right-0 mt-2 w-60 bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 py-1.5 z-50">
                  <div className="px-4 py-2.5 border-b border-outline-variant/25">
                    <p className="font-label-md text-label-md font-semibold text-on-surface truncate">
                      {user?.name}
                    </p>
                    <p className="font-caption text-caption text-on-surface-variant truncate">
                      {user?.email}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setProfileOpen(true);
                    }}
                    className="w-full px-4 py-2.5 text-left font-body-sm text-body-sm text-on-surface hover:bg-surface-container-low flex items-center gap-2.5 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px] text-primary-container">
                      person
                    </span>
                    <span>Xem hồ sơ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setPasswordOpen(true);
                    }}
                    className="w-full px-4 py-2.5 text-left font-body-sm text-body-sm text-on-surface hover:bg-surface-container-low flex items-center gap-2.5 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px] text-secondary">
                      key
                    </span>
                    <span>Đổi mật khẩu</span>
                  </button>

                  <div className="my-1 h-px bg-outline-variant/25" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full px-4 py-2.5 text-left font-body-sm text-body-sm text-error hover:bg-error-container/40 flex items-center gap-2.5 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">logout</span>
                    <span>Đăng xuất</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        {/* Tier-1 Main Canvas */}
        <main className={`flex-1 p-4 sm:p-6 lg:p-8 ${isAuthenticated ? 'bg-slate-100' : 'bg-surface-container-low'}`}>
          {children || <Outlet />}
        </main>

        <footer className="w-full bg-surface-container-lowest border-t border-outline-variant/30 py-3 px-6 text-center">
          <p className="font-caption text-caption text-on-surface-variant">
            © 2026 Hệ thống Lớp học Trực tuyến — Đồ án MERN Stack
          </p>
        </footer>
      </div>

      <ProfileModal
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={user}
      />
      <ChangePasswordModal
        isOpen={passwordOpen}
        onClose={() => setPasswordOpen(false)}
      />
    </div>
  );
}
