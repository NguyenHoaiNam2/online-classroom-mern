import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();
  const dashboardPath = user?.role ? `/${user.role}/dashboard` : '/login';

  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface min-h-screen flex flex-col">
      {/* Top Sticky Navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/40">
        <div className="h-20 max-w-[1280px] mx-auto px-4 sm:px-margin flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-space-sm group focus:outline-none"
          >
            <span className="material-symbols-outlined text-primary-container text-[32px] transition-transform group-hover:scale-105">
              school
            </span>
            <span className="font-headline-sm text-headline-sm font-bold tracking-tight text-on-surface uppercase">
              HỌC TRỰC TUYẾN
            </span>
          </Link>

          <nav
            className="hidden md:flex items-center gap-space-xl"
            aria-label="Điều hướng trang chủ"
          >
            <a
              href="#tinh-nang"
              className="font-label-md text-label-md text-on-surface-variant hover:text-primary-container transition-colors"
            >
              Tính năng
            </a>
            <a
              href="#quy-trinh"
              className="font-label-md text-label-md text-on-surface-variant hover:text-primary-container transition-colors"
            >
              Quy trình
            </a>
            <a
              href="#ho-tro"
              className="font-label-md text-label-md text-on-surface-variant hover:text-primary-container transition-colors"
            >
              Hỗ trợ
            </a>
          </nav>

          <div className="flex items-center gap-space-md">
            <Link
              to={dashboardPath}
              className="inline-flex items-center justify-center bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md px-space-lg py-space-sm rounded-lg shadow-sm transition-all focus:outline-none"
            >
              {user ? 'Vào bảng điều khiển' : 'Đăng nhập'}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 pt-20 bg-gradient-to-b from-surface via-surface-container-low to-surface-bright">
        <div className="flex flex-col w-full">
          {/* Top Ambient Glow Aura & Hero Section */}
          <div className="relative w-full overflow-hidden">
            <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[1100px] h-[480px] bg-gradient-to-tr from-primary/10 via-secondary-container/20 to-tertiary/10 blur-3xl pointer-events-none rounded-full" />

            <section className="relative max-w-[1280px] w-full mx-auto px-4 sm:px-margin pt-12 pb-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
                {/* Left Column: Copywriting & Actions */}
                <div className="lg:col-span-7 flex flex-col items-start z-10">
                  <div className="inline-flex items-center gap-space-xs bg-surface-container-high/60 border border-outline-variant/60 px-3.5 py-1.5 rounded-full mb-6 shadow-sm backdrop-blur-sm">
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary font-semibold">
                      Cổng Học Tập Nội Bộ • 2026
                    </span>
                  </div>

                  <h1 className="font-display-hero-mobile sm:font-display-hero text-display-hero-mobile sm:text-display-hero text-on-surface tracking-tight mb-5">
                    Hệ thống Lớp học <br className="hidden sm:inline" />
                    <span className="bg-gradient-to-r from-primary via-secondary to-tertiary bg-clip-text text-transparent">
                      Trực tuyến
                    </span>
                  </h1>

                  <p className="font-body-lg text-body-lg text-on-surface-variant max-w-xl mb-8 leading-relaxed">
                    Nền tảng số hóa toàn diện dành cho giảng dạy và học tập: kết nối lớp học trực tuyến, quản lý bài tập, bài kiểm tra trắc nghiệm tức thì và tương tác trao đổi thời gian thực.
                  </p>

                  <div className="flex flex-wrap items-center gap-space-md mb-10">
                    <Link
                      to={dashboardPath}
                      className="group inline-flex items-center gap-space-xs bg-primary hover:bg-on-primary-fixed-variant text-on-primary font-label-md text-label-md px-7 py-3.5 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 focus:outline-none"
                    >
                      <span>
                        {user ? 'Đi tới Không gian làm việc' : 'Truy cập Cổng học tập'}
                      </span>
                      <span className="material-symbols-outlined text-[20px] transition-transform group-hover:translate-x-1">
                        arrow_forward
                      </span>
                    </Link>

                    <div className="inline-flex items-center gap-space-xs bg-surface-container-lowest px-4 py-3 rounded-xl border border-outline-variant/50 shadow-sm">
                      <span className="material-symbols-outlined text-secondary text-[18px]">
                        verified_user
                      </span>
                      <span className="font-caption text-caption font-semibold text-on-surface-variant tracking-wide">
                        MERN Stack + Socket.io • Bảo mật nội bộ
                      </span>
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div className="w-full pt-6 border-t border-outline-variant/40 flex flex-wrap items-center gap-x-8 gap-y-3 text-on-surface-variant">
                    <div className="inline-flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[18px]">
                        check_circle
                      </span>
                      <span className="font-label-md text-label-md text-on-surface font-medium">
                        100% Trực tuyến
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-2">
                      <span className="material-symbols-outlined text-secondary text-[18px]">
                        bolt
                      </span>
                      <span className="font-label-md text-label-md text-on-surface font-medium">
                        Thời gian thực (Socket.io)
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-2">
                      <span className="material-symbols-outlined text-tertiary text-[18px]">
                        auto_stories
                      </span>
                      <span className="font-label-md text-label-md text-on-surface font-medium">
                        Quản trị Tập trung
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Floating Classroom Preview Card */}
                <div className="lg:col-span-5 relative mt-8 lg:mt-0">
                  <div className="absolute -inset-4 bg-gradient-to-tr from-secondary-fixed/40 to-tertiary-fixed/30 rounded-3xl blur-2xl -z-10" />
                  <div className="w-full bg-surface-container-lowest/95 backdrop-blur-md rounded-2xl border border-outline-variant/60 shadow-xl p-6 relative overflow-hidden transition-all duration-300 hover:shadow-2xl">
                    <div className="flex items-center justify-between gap-space-sm pb-4 mb-5 border-b border-outline-variant/30">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full font-caption text-caption font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Đang diễn ra
                        </span>
                        <span className="inline-flex items-center bg-surface-container text-secondary px-2.5 py-1 rounded-full font-caption text-caption font-semibold">
                          WEB-01
                        </span>
                      </div>
                      <span className="material-symbols-outlined text-outline text-[20px]">
                        more_horiz
                      </span>
                    </div>

                    <div className="mb-6">
                      <p className="font-caption text-caption uppercase tracking-wider text-outline font-semibold mb-1">
                        Lớp học hiện tại
                      </p>
                      <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold tracking-tight">
                        Lập trình Ứng dụng Web nâng cao - CS402
                      </h2>
                    </div>

                    <div className="grid grid-cols-2 gap-space-md mb-6">
                      <div className="bg-surface-container-low/70 rounded-xl p-4 flex flex-col items-center justify-center border border-outline-variant/30">
                        <div className="relative w-24 h-24 mb-2 flex items-center justify-center">
                          <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                            <circle
                              className="text-surface-container-high"
                              cx="50"
                              cy="50"
                              fill="none"
                              r="40"
                              stroke="currentColor"
                              strokeWidth="8"
                            />
                            <circle
                              className="text-primary"
                              cx="50"
                              cy="50"
                              fill="none"
                              r="40"
                              stroke="currentColor"
                              strokeDasharray="251.2"
                              strokeDashoffset="62.8"
                              strokeLinecap="round"
                              strokeWidth="8"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="font-headline-sm text-headline-sm font-bold text-on-surface">
                              75%
                            </span>
                          </div>
                        </div>
                        <span className="font-label-sm text-label-sm text-on-surface-variant font-medium text-center">
                          Tiến độ học kỳ
                        </span>
                      </div>

                      <div className="bg-surface-container-low/70 rounded-xl p-4 flex flex-col justify-between border border-outline-variant/30">
                        <div className="flex items-center justify-between">
                          <span className="font-caption text-caption font-semibold uppercase tracking-wider text-outline">
                            Điểm số
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full text-caption font-bold">
                            <span
                              className="material-symbols-outlined text-[14px]"
                              style={{ fontVariationSettings: "'FILL' 1" }}
                            >
                              star
                            </span>{' '}
                            4.9
                          </span>
                        </div>
                        <div className="my-auto py-2">
                          <div className="font-headline-lg text-headline-lg font-bold text-secondary">
                            8.5
                            <span className="font-headline-sm text-headline-sm font-normal text-on-surface-variant">
                              /10
                            </span>
                          </div>
                        </div>
                        <span className="font-caption text-caption text-on-surface-variant leading-tight">
                          Chuyên cần &amp; Kiểm tra giữa kỳ
                        </span>
                      </div>
                    </div>

                    <div className="bg-surface-container-lowest rounded-xl p-3.5 border border-outline-variant/40 space-y-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-label-sm text-label-sm font-semibold text-on-surface flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-primary text-[16px]">
                            forum
                          </span>
                          Thảo luận lớp học
                        </span>
                        <span className="font-caption text-caption text-outline">Vừa xong</span>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-secondary text-on-secondary flex items-center justify-center shrink-0 font-label-sm font-bold text-xs">
                          TS
                        </div>
                        <div className="flex-1 bg-surface-container-low p-2.5 rounded-lg rounded-tl-none">
                          <div className="flex items-center justify-between mb-0.5">
                            <span className="font-caption text-caption font-semibold text-on-surface">
                              TS. Hoàng Văn Nam
                            </span>
                            <span className="font-caption text-caption text-outline">10:14</span>
                          </div>
                          <p className="font-body-sm text-body-sm text-on-surface-variant leading-snug">
                            Thầy đã tải lên đề kiểm tra Lab 4 (MERN Auth &amp; JWT). Hạn nộp là 23:59 hôm nay nhé cả lớp!
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5 flex-row-reverse">
                        <div className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 font-label-sm font-bold text-xs">
                          AN
                        </div>
                        <div className="flex-1 bg-primary text-on-primary p-2.5 rounded-lg rounded-tr-none">
                          <div className="flex items-center justify-between mb-0.5">
                            <span className="font-caption text-caption font-semibold text-on-primary/90">
                              Nguyễn Văn An
                            </span>
                            <span className="font-caption text-caption text-on-primary/70">10:16</span>
                          </div>
                          <p className="font-body-sm text-body-sm text-on-primary leading-snug">
                            Em đã nộp bài tập qua hệ thống rồi ạ!
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-outline-variant/30 flex items-center justify-between">
                      <div className="flex -space-x-1.5 overflow-hidden">
                        <div className="h-6 w-6 rounded-full ring-2 ring-surface-container-lowest bg-surface-container-high flex items-center justify-center text-xs font-semibold text-on-surface">
                          ĐM
                        </div>
                        <div className="h-6 w-6 rounded-full ring-2 ring-surface-container-lowest bg-primary-fixed flex items-center justify-center text-xs font-semibold text-on-primary-fixed">
                          LQ
                        </div>
                        <div className="h-6 w-6 rounded-full ring-2 ring-surface-container-lowest bg-secondary-fixed flex items-center justify-center text-xs font-semibold text-on-secondary-fixed">
                          TL
                        </div>
                        <div className="h-6 w-6 rounded-full ring-2 ring-surface-container-lowest bg-surface-variant flex items-center justify-center text-xs font-semibold text-on-surface-variant">
                          +42
                        </div>
                      </div>
                      <span className="font-caption text-caption text-outline font-medium">
                        45 sinh viên đang trực tuyến
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Role Feature Cards Section */}
          <section id="tinh-nang" className="w-full bg-surface-container-low/50 py-16">
            <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-margin">
              <div className="text-center max-w-2xl mx-auto mb-14">
                <div className="inline-flex items-center gap-1.5 bg-surface-container-high text-primary px-3 py-1 rounded-full font-label-sm text-label-sm uppercase tracking-wider font-semibold mb-3">
                  Kiến Trúc Đa Phân Quyền
                </div>
                <h2 className="font-headline-xl-mobile sm:font-headline-xl text-headline-xl-mobile sm:text-headline-xl text-on-surface font-bold tracking-tight mb-3">
                  Phân quyền &amp; Tính năng cốt lõi
                </h2>
                <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                  Tối ưu hóa quy trình giảng dạy và học tập cho từng đối tượng người dùng, đảm bảo tính bảo mật và vận hành thông suốt.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg pb-4">
                {/* Card 1: Sinh viên */}
                <div className="bg-surface-container-lowest rounded-xl p-8 border border-outline-variant/60 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group">
                  <div>
                    <div className="w-12 h-12 rounded-xl bg-primary-fixed flex items-center justify-center text-primary mb-6 transition-transform group-hover:scale-110">
                      <span className="material-symbols-outlined text-[26px]">school</span>
                    </div>
                    <span className="font-caption text-caption uppercase tracking-wider text-primary font-bold">
                      Người học
                    </span>
                    <h3 className="font-headline-md text-headline-md text-on-surface font-semibold mt-1 mb-3">
                      Dành cho Sinh viên
                    </h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed mb-6">
                      Truy cập phòng học trực tuyến, xem thời khóa biểu, nộp bài tập file đính kèm, thực hiện bài kiểm tra trắc nghiệm chấm điểm tự động và theo dõi tiến độ học tập.
                    </p>
                    <ul className="space-y-3 mb-6">
                      <li className="flex items-start gap-2.5">
                        <span className="material-symbols-outlined text-primary text-[18px] mt-0.5 shrink-0">
                          check_circle
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface font-medium">
                          Đăng ký lớp học &amp; kiểm tra trùng lịch
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="material-symbols-outlined text-primary text-[18px] mt-0.5 shrink-0">
                          check_circle
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface font-medium">
                          Nộp bài tập &amp; làm trắc nghiệm trực tuyến
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="material-symbols-outlined text-primary text-[18px] mt-0.5 shrink-0">
                          check_circle
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface font-medium">
                          Tương tác trao đổi thời gian thực
                        </span>
                      </li>
                    </ul>
                  </div>
                  <Link
                    to={dashboardPath}
                    className="pt-5 border-t border-outline-variant/30 flex items-center justify-between text-primary font-label-md text-label-md font-semibold"
                  >
                    <span>Không gian sinh viên</span>
                    <span className="material-symbols-outlined text-[20px] transition-transform group-hover:translate-x-1">
                      arrow_forward
                    </span>
                  </Link>
                </div>

                {/* Card 2: Giảng viên */}
                <div className="bg-surface-container-lowest rounded-xl p-8 border border-outline-variant/60 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-tertiary" />
                  <div>
                    <div className="w-12 h-12 rounded-xl bg-tertiary-fixed flex items-center justify-center text-tertiary mb-6 transition-transform group-hover:scale-110">
                      <span className="material-symbols-outlined text-[26px]">co_present</span>
                    </div>
                    <span className="font-caption text-caption uppercase tracking-wider text-tertiary font-bold">
                      Giảng dạy &amp; Học liệu
                    </span>
                    <h3 className="font-headline-md text-headline-md text-on-surface font-semibold mt-1 mb-3">
                      Dành cho Giảng viên
                    </h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed mb-6">
                      Mở lớp học theo môn, đăng tải tài liệu PDF/Video, bật phòng học trực tuyến, giao bài tập/trắc nghiệm và chấm điểm sinh viên nhanh chóng.
                    </p>
                    <ul className="space-y-3 mb-6">
                      <li className="flex items-start gap-2.5">
                        <span className="material-symbols-outlined text-tertiary text-[18px] mt-0.5 shrink-0">
                          check_circle
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface font-medium">
                          Tạo lớp học &amp; phân phối học liệu
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="material-symbols-outlined text-tertiary text-[18px] mt-0.5 shrink-0">
                          check_circle
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface font-medium">
                          Soạn đề trắc nghiệm chấm điểm tự động
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="material-symbols-outlined text-tertiary text-[18px] mt-0.5 shrink-0">
                          check_circle
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface font-medium">
                          Theo dõi sĩ số &amp; chấm bài trực tiếp
                        </span>
                      </li>
                    </ul>
                  </div>
                  <Link
                    to={dashboardPath}
                    className="pt-5 border-t border-outline-variant/30 flex items-center justify-between text-tertiary font-label-md text-label-md font-semibold"
                  >
                    <span>Bàn làm việc giảng viên</span>
                    <span className="material-symbols-outlined text-[20px] transition-transform group-hover:translate-x-1">
                      arrow_forward
                    </span>
                  </Link>
                </div>

                {/* Card 3: Quản trị viên */}
                <div className="bg-surface-container-lowest rounded-xl p-8 border border-outline-variant/60 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group">
                  <div>
                    <div className="w-12 h-12 rounded-xl bg-secondary-fixed flex items-center justify-center text-secondary mb-6 transition-transform group-hover:scale-110">
                      <span className="material-symbols-outlined text-[26px]">
                        admin_panel_settings
                      </span>
                    </div>
                    <span className="font-caption text-caption uppercase tracking-wider text-secondary font-bold">
                      Hệ thống &amp; Vận hành
                    </span>
                    <h3 className="font-headline-md text-headline-md text-on-surface font-semibold mt-1 mb-3">
                      Dành cho Quản trị viên
                    </h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed mb-6">
                      Cấp phát tài khoản giảng viên và sinh viên, quản lý danh mục môn học, giám sát sĩ số các lớp học phần và thực hiện gom lớp khi thiếu sĩ số.
                    </p>
                    <ul className="space-y-3 mb-6">
                      <li className="flex items-start gap-2.5">
                        <span className="material-symbols-outlined text-secondary text-[18px] mt-0.5 shrink-0">
                          check_circle
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface font-medium">
                          Quản lý tài khoản &amp; khóa bảo mật
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="material-symbols-outlined text-secondary text-[18px] mt-0.5 shrink-0">
                          check_circle
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface font-medium">
                          Quản lý danh mục môn học &amp; khóa học
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="material-symbols-outlined text-secondary text-[18px] mt-0.5 shrink-0">
                          check_circle
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface font-medium">
                          Gom lớp tự động kiểm tra trùng lịch
                        </span>
                      </li>
                    </ul>
                  </div>
                  <Link
                    to={dashboardPath}
                    className="pt-5 border-t border-outline-variant/30 flex items-center justify-between text-secondary font-label-md text-label-md font-semibold"
                  >
                    <span>Bảng điều khiển quản trị</span>
                    <span className="material-symbols-outlined text-[20px] transition-transform group-hover:translate-x-1">
                      arrow_forward
                    </span>
                  </Link>
                </div>
              </div>

              {/* Workflow Strip (#quy-trinh) */}
              <div
                id="quy-trinh"
                className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6"
              >
                <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant/40 shadow-sm">
                  <span className="font-caption text-caption uppercase tracking-wider text-primary font-bold">
                    Bước 01
                  </span>
                  <h4 className="font-headline-sm text-headline-sm text-on-surface font-semibold mt-1 mb-2">
                    Cấp tài khoản nội bộ
                  </h4>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Quản trị viên tạo danh mục môn học và cấp tài khoản đăng nhập cho Giảng viên, Sinh viên.
                  </p>
                </div>
                <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant/40 shadow-sm">
                  <span className="font-caption text-caption uppercase tracking-wider text-secondary font-bold">
                    Bước 02
                  </span>
                  <h4 className="font-headline-sm text-headline-sm text-on-surface font-semibold mt-1 mb-2">
                    Mở lớp &amp; Đăng ký học phần
                  </h4>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Giảng viên mở lớp học kèm lịch cố định; Sinh viên đăng ký vào lớp có chỗ trống và không trùng lịch.
                  </p>
                </div>
                <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant/40 shadow-sm">
                  <span className="font-caption text-caption uppercase tracking-wider text-tertiary font-bold">
                    Bước 03
                  </span>
                  <h4 className="font-headline-sm text-headline-sm text-on-surface font-semibold mt-1 mb-2">
                    Học tập &amp; Đánh giá
                  </h4>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Học qua tài liệu, thảo luận trực tiếp Socket.io, làm trắc nghiệm tự động chấm và nộp bài tập trực tuyến.
                  </p>
                </div>
              </div>

              {/* Trust Bar / Institutional Note (#ho-tro) */}
              <div
                id="ho-tro"
                className="mt-12 p-6 rounded-xl bg-surface-container-lowest border border-outline-variant/50 flex flex-wrap items-center justify-between gap-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary text-[28px]">
                    lock
                  </span>
                  <div>
                    <div className="font-label-md text-label-md font-semibold text-on-surface">
                      Đăng nhập tài khoản nội bộ nhà trường
                    </div>
                    <div className="font-caption text-caption text-on-surface-variant">
                      Tài khoản được cấp trực tiếp bởi Quản trị viên hệ thống. Không mở đăng ký tự do.
                    </div>
                  </div>
                </div>
                <Link
                  to={dashboardPath}
                  className="inline-flex items-center gap-1.5 text-primary hover:text-on-primary-fixed-variant font-label-md text-label-md font-semibold focus:outline-none"
                >
                  <span>{user ? 'Vào bảng điều khiển' : 'Đăng nhập Cổng nội bộ'}</span>
                  <span className="material-symbols-outlined text-[18px]">
                    arrow_forward
                  </span>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="w-full bg-surface-container-lowest/80 border-t border-outline-variant/40 py-6">
        <div className="max-w-[1280px] mx-auto px-margin text-center font-body-sm text-body-sm text-on-surface-variant">
          © 2026 Hệ thống Lớp học Trực tuyến — Đồ án MERN Stack
        </div>
      </footer>
    </div>
  );
}
