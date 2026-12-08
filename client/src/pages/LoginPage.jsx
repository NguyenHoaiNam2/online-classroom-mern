import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const notice = location.state?.notice || '';

  if (loading) {
    return <LoadingSpinner fullScreen text="Đang kiểm tra phiên đăng nhập..." />;
  }

  if (user?.role) {
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu');
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login(trimmedEmail, password);
      navigate(`/${loggedInUser.role}/dashboard`, { replace: true });
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface antialiased min-h-screen">
      <div className="w-full min-h-screen grid grid-cols-1 lg:grid-cols-2">
        {/* LEFT PANEL: Academic Credential & Authority */}
        <section className="bg-gradient-to-br from-primary via-primary-container to-tertiary text-on-primary p-8 md:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden select-none">
          <div className="absolute inset-0 pointer-events-none opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px]" />
          <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-secondary-container/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-tertiary-container/30 blur-3xl pointer-events-none" />

          {/* Top Header / Brand Logo */}
          <header className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center shadow-sm">
                <span
                  className="material-symbols-outlined text-white text-2xl"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  school
                </span>
              </div>
              <div>
                <span className="font-headline-sm text-headline-sm font-bold tracking-wider text-white block uppercase">
                  Học Trực Tuyến
                </span>
                <span className="font-caption text-caption text-primary-fixed tracking-widest uppercase">
                  Cổng Học Thuật Số Hóa
                </span>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-white font-label-sm text-label-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Hệ thống nội bộ: Sẵn sàng</span>
            </div>
          </header>

          {/* Center: Vector Academic Composition (Strictly non-character) */}
          <div className="relative z-10 my-10 lg:my-auto flex flex-col items-center justify-center">
            <div className="w-full max-w-md flex justify-between items-center -mb-4 z-20 px-2 pointer-events-none">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md shadow-lg text-white font-label-sm text-label-sm">
                <span className="material-symbols-outlined text-sm text-secondary-fixed">
                  verified_user
                </span>
                <span>Xác thực JWT nội bộ</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md shadow-lg text-white font-label-sm text-label-sm">
                <span className="material-symbols-outlined text-sm text-secondary-container">
                  sync
                </span>
                <span>Đồng bộ thời gian thực</span>
              </div>
            </div>

            <div className="w-full max-w-lg relative p-4 flex items-center justify-center">
              <svg
                className="w-full max-w-sm drop-shadow-2xl"
                fill="none"
                viewBox="0 0 460 340"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient id="laptopGrad" x1="0%" x2="100%" y1="0%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0.05" />
                  </linearGradient>
                  <linearGradient id="screenGrad" x1="0%" x2="0%" y1="0%" y2="100%">
                    <stop offset="0%" stopColor="#0f172a" />
                    <stop offset="100%" stopColor="#1e293b" />
                  </linearGradient>
                  <linearGradient id="book1Grad" x1="0%" x2="100%" y1="0%" y2="0%">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#0284c7" />
                  </linearGradient>
                  <linearGradient id="book2Grad" x1="0%" x2="100%" y1="0%" y2="0%">
                    <stop offset="0%" stopColor="#818cf8" />
                    <stop offset="100%" stopColor="#4f46e5" />
                  </linearGradient>
                </defs>
                <ellipse
                  cx="230"
                  cy="305"
                  fill="#000000"
                  fillOpacity="0.28"
                  rx="190"
                  ry="18"
                />
                <g transform="translate(48, 185)">
                  <rect fill="url(#book1Grad)" height="22" rx="4" width="130" x="0" y="70" />
                  <rect
                    fill="#ffffff"
                    fillOpacity="0.85"
                    height="14"
                    rx="2"
                    width="112"
                    x="12"
                    y="74"
                  />
                  <rect fill="url(#book2Grad)" height="22" rx="4" width="124" x="8" y="44" />
                  <rect
                    fill="#ffffff"
                    fillOpacity="0.9"
                    height="14"
                    rx="2"
                    width="106"
                    x="20"
                    y="48"
                  />
                  <g transform="rotate(-6 15 25)">
                    <rect fill="#60a5fa" height="20" rx="4" width="115" x="15" y="16" />
                    <rect fill="#f8fafc" height="12" rx="2" width="98" x="25" y="20" />
                    <line
                      stroke="#94a3b8"
                      strokeLinecap="round"
                      strokeWidth="2"
                      x1="30"
                      x2="65"
                      y1="26"
                      y2="26"
                    />
                  </g>
                  <path d="M 95 38 L 95 76 L 87 68 L 79 76 L 79 38 Z" fill="#f59e0b" />
                </g>
                <g transform="translate(145, 55)">
                  <rect
                    fill="url(#laptopGrad)"
                    height="175"
                    rx="14"
                    stroke="#ffffff"
                    strokeOpacity="0.3"
                    strokeWidth="1.5"
                    width="265"
                    x="0"
                    y="0"
                  />
                  <rect fill="url(#screenGrad)" height="159" rx="8" width="249" x="8" y="8" />
                  <circle cx="22" cy="22" fill="#ef4444" r="3.5" />
                  <circle cx="33" cy="22" fill="#f59e0b" r="3.5" />
                  <circle cx="44" cy="22" fill="#10b981" r="3.5" />
                  <rect
                    fill="#38bdf8"
                    fillOpacity="0.8"
                    height="4"
                    rx="2"
                    width="70"
                    x="20"
                    y="40"
                  />
                  <rect
                    fill="#94a3b8"
                    fillOpacity="0.5"
                    height="4"
                    rx="2"
                    width="110"
                    x="20"
                    y="52"
                  />
                  <rect
                    fill="#818cf8"
                    fillOpacity="0.7"
                    height="4"
                    rx="2"
                    width="80"
                    x="35"
                    y="64"
                  />
                  <rect
                    fill="#a78bfa"
                    fillOpacity="0.6"
                    height="4"
                    rx="2"
                    width="60"
                    x="35"
                    y="76"
                  />
                  <path
                    d="M 140 120 Q 165 75, 185 95 T 235 60"
                    fill="none"
                    stroke="#38bdf8"
                    strokeLinecap="round"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M 140 120 Q 165 75, 185 95 T 235 60 L 235 130 L 140 130 Z"
                    fill="#38bdf8"
                    fillOpacity="0.12"
                  />
                  <circle cx="235" cy="60" fill="#38bdf8" r="4" />
                  <circle cx="185" cy="95" fill="#818cf8" r="3" />
                  <rect fill="#334155" height="4" rx="2" width="225" x="20" y="145" />
                  <rect fill="#2563eb" height="4" rx="2" width="150" x="20" y="145" />
                  <circle cx="170" cy="147" fill="#ffffff" r="5" />
                  <path
                    d="M -25 175 L 290 175 C 298 175 303 182 296 188 L 270 205 C 267 207 263 208 259 208 L 6 208 C 2 208 -2 207 -5 205 L -31 188 C -38 182 -33 175 -25 175 Z"
                    fill="#cbd5e1"
                  />
                  <rect fill="#94a3b8" height="4" rx="2" width="55" x="105" y="177" />
                  <rect
                    fill="#e2e8f0"
                    height="15"
                    rx="3"
                    stroke="#94a3b8"
                    strokeWidth="0.5"
                    width="65"
                    x="100"
                    y="186"
                  />
                </g>
                <g transform="translate(340, 25)">
                  <circle
                    cx="48"
                    cy="48"
                    fill="#2563eb"
                    fillOpacity="0.15"
                    r="44"
                    stroke="#93c5fd"
                    strokeDasharray="3 3"
                    strokeWidth="1.2"
                  />
                  <ellipse
                    cx="48"
                    cy="48"
                    fill="none"
                    rx="44"
                    ry="18"
                    stroke="#60a5fa"
                    strokeWidth="1.2"
                  />
                  <ellipse
                    cx="48"
                    cy="48"
                    fill="none"
                    rx="18"
                    ry="44"
                    stroke="#60a5fa"
                    strokeWidth="1.2"
                  />
                  <line stroke="#93c5fd" strokeWidth="1" x1="4" x2="92" y1="48" y2="48" />
                  <line stroke="#93c5fd" strokeWidth="1" x1="48" x2="48" y1="4" y2="92" />
                  <circle cx="78" cy="36" fill="#38bdf8" r="3.5" />
                  <circle cx="28" cy="68" fill="#facc15" r="3.5" />
                  <circle cx="48" cy="4" fill="#ffffff" r="3" />
                </g>
              </svg>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-4 text-center w-full max-w-sm border-t border-white/10">
              <div>
                <div className="font-headline-sm text-headline-sm font-bold text-white">
                  3 Vai trò
                </div>
                <div className="font-caption text-caption text-primary-fixed uppercase tracking-wider">
                  Phân quyền chuẩn
                </div>
              </div>
              <div>
                <div className="font-headline-sm text-headline-sm font-bold text-white">
                  Realtime
                </div>
                <div className="font-caption text-caption text-primary-fixed uppercase tracking-wider">
                  Socket.io Chat
                </div>
              </div>
              <div>
                <div className="font-headline-sm text-headline-sm font-bold text-white">
                  MERN
                </div>
                <div className="font-caption text-caption text-primary-fixed uppercase tracking-wider">
                  Cổng đào tạo
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Headline */}
          <div className="relative z-10 pt-4">
            <h2 className="font-headline-lg text-headline-lg font-bold text-white leading-tight mb-2 tracking-tight">
              Kết nối giảng đường mọi lúc, mọi nơi
            </h2>
            <p className="font-body-md text-body-md text-primary-fixed/90 max-w-lg mb-4">
              Hệ thống quản lý học tập và phòng học trực tuyến tập trung dành cho cán bộ giảng viên và sinh viên.
            </p>
            <div className="flex items-center gap-2 text-white/70 font-caption text-caption uppercase tracking-wider">
              <span className="material-symbols-outlined text-sm">terminal</span>
              <span>Phiên bản Cổng nội bộ 2026 • Xác thực tập trung</span>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Primary Authentication Flow */}
        <section className="bg-surface-container-lowest min-h-screen flex flex-col justify-between p-6 sm:p-10 lg:p-16">
          <div className="w-full flex items-center justify-between">
            <Link
              to="/"
              className="font-body-sm text-body-sm font-medium text-on-surface-variant hover:text-primary transition-colors flex items-center gap-2 group"
            >
              <span className="material-symbols-outlined text-base group-hover:-translate-x-1 transition-transform">
                arrow_back
              </span>
              <span>Quay lại Trang chủ</span>
            </Link>
            <div className="flex items-center gap-2 text-on-surface-variant font-label-sm text-label-sm">
              <span className="material-symbols-outlined text-base text-primary">lock</span>
              <span>Phiên làm việc bảo mật</span>
            </div>
          </div>

          <div className="w-full max-w-md mx-auto my-auto py-8">
            <div className="mb-8">
              <h1 className="font-headline-xl-mobile sm:font-headline-xl text-headline-xl-mobile sm:text-headline-xl font-bold text-on-surface tracking-tight mb-2">
                Đăng nhập hệ thống
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Nhập tài khoản trường cấp để tiếp tục vào không gian học tập.
              </p>
            </div>

            {notice ? (
              <div
                role="status"
                className="mb-5 flex items-start gap-2.5 rounded-xl bg-surface-container px-4 py-3 text-primary font-body-sm text-body-sm border border-primary/20"
              >
                <span className="material-symbols-outlined text-[18px] mt-0.5 shrink-0">
                  check_circle
                </span>
                <span>{notice}</span>
              </div>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl bg-error-container px-4 py-3 text-on-error-container font-body-sm text-body-sm"
              >
                <span className="material-symbols-outlined text-[18px] mt-0.5 shrink-0">
                  error
                </span>
                <span>{error}</span>
              </div>
            ) : null}

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label
                  className="block font-label-md text-label-md text-on-surface mb-1.5"
                  htmlFor="login-email"
                >
                  Email trường cấp <span className="text-error">*</span>
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-on-surface-variant">
                    <span className="material-symbols-outlined text-xl">
                      alternate_email
                    </span>
                  </div>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    disabled={submitting}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@school.edu.vn"
                    className="w-full pl-11 pr-4 py-3 bg-surface text-on-surface font-body-md text-body-md rounded-xl border border-outline-variant/40 outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary focus:border-primary transition-all disabled:opacity-60"
                  />
                </div>
              </div>

              <div>
                <label
                  className="block font-label-md text-label-md text-on-surface mb-1.5"
                  htmlFor="login-password"
                >
                  Mật khẩu <span className="text-error">*</span>
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-on-surface-variant">
                    <span className="material-symbols-outlined text-xl">lock</span>
                  </div>
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    disabled={submitting}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-11 pr-11 py-3 bg-surface text-on-surface font-body-md text-body-md rounded-xl border border-outline-variant/40 outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary focus:border-primary transition-all disabled:opacity-60"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-on-surface-variant hover:text-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-xl select-none">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-primary hover:bg-on-primary-fixed-variant text-on-primary font-headline-sm text-headline-sm font-semibold py-3.5 px-6 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <span className="w-5 h-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    <span>Đang đăng nhập...</span>
                  </>
                ) : (
                  <>
                    <span>Đăng nhập</span>
                    <span aria-hidden="true" className="material-symbols-outlined text-xl">login</span>
                  </>
                )}
              </button>
            </form>

            {/* Institutional Security & Non-Registration Notice */}
            <div className="bg-surface-container-low rounded-xl p-4 mt-8 flex items-start gap-3 text-left border border-outline-variant/30">
              <span
                className="material-symbols-outlined text-secondary text-xl shrink-0 mt-0.5"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                policy
              </span>
              <div className="space-y-1">
                <p className="font-label-sm text-label-sm text-on-surface font-semibold">
                  Quy định cấp phát tài khoản học vụ
                </p>
                <p className="font-caption text-caption text-on-surface-variant leading-relaxed">
                  Tài khoản được cấp bởi Quản trị viên nhà trường. Hệ thống phục vụ nội bộ và{' '}
                  <span className="font-semibold text-on-surface">
                    không mở chức năng tự do đăng ký
                  </span>
                  . Nếu quên mật khẩu hoặc chưa có tài khoản, vui lòng liên hệ Quản trị viên để được cấp lại.
                </p>
              </div>
            </div>
          </div>

          <footer className="pt-6 text-center">
            <p className="font-caption text-caption text-on-surface-variant">
              © 2026 Hệ thống Lớp học Trực tuyến — Đồ án MERN Stack
            </p>
          </footer>
        </section>
      </div>
    </div>
  );
}
