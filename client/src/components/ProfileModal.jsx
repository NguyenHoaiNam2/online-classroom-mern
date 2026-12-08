import React from 'react';

const ROLE_LABELS = {
  admin: 'Quản trị viên',
  teacher: 'Giảng viên',
  student: 'Sinh viên'
};

const ROLE_BADGE_STYLES = {
  admin: 'bg-secondary-fixed text-on-secondary-fixed',
  teacher: 'bg-tertiary-fixed text-on-tertiary-fixed',
  student: 'bg-primary-fixed text-on-primary-fixed'
};

export default function ProfileModal({ isOpen, onClose, user }) {
  if (!isOpen || !user) return null;

  const initials = (user.name || user.email || 'U')
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-outline-variant/30 flex items-center justify-between bg-surface-container-low/60">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-primary-container text-[22px]">
              badge
            </span>
            <h2
              id="profile-modal-title"
              className="font-headline-sm text-headline-sm text-on-surface font-bold"
            >
              Hồ sơ cá nhân
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary-container text-on-primary flex items-center justify-center font-headline-sm text-headline-sm font-bold shadow-sm shrink-0">
              {initials || 'U'}
            </div>
            <div className="min-w-0">
              <p className="font-headline-sm text-headline-sm text-on-surface font-bold truncate">
                {user.name}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-caption text-caption font-semibold ${
                    ROLE_BADGE_STYLES[user.role] || 'bg-surface-container text-on-surface'
                  }`}
                >
                  {ROLE_LABELS[user.role] || user.role}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-caption text-caption font-semibold ${
                    user.isLocked
                      ? 'bg-error-container text-on-error-container'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      user.isLocked ? 'bg-error' : 'bg-emerald-500'
                    }`}
                  />
                  {user.isLocked ? 'Đã khóa' : 'Đang hoạt động'}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3 bg-surface-container-low/70 rounded-xl p-4 border border-outline-variant/30">
            <div className="flex items-center justify-between gap-4">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Mã định danh
              </span>
              <span className="font-label-md text-label-md font-semibold text-on-surface">
                {user.userCode || 'Chưa cấp mã'}
              </span>
            </div>
            <div className="h-px bg-outline-variant/25" />
            <div className="flex items-center justify-between gap-4">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Họ và tên
              </span>
              <span className="font-label-md text-label-md font-semibold text-on-surface text-right">
                {user.name}
              </span>
            </div>
            <div className="h-px bg-outline-variant/25" />
            <div className="flex items-center justify-between gap-4">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Email đăng nhập
              </span>
              <span className="font-label-md text-label-md font-medium text-primary break-all text-right">
                {user.email}
              </span>
            </div>
            <div className="h-px bg-outline-variant/25" />
            <div className="flex items-center justify-between gap-4">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Vai trò hệ thống
              </span>
              <span className="font-label-md text-label-md font-semibold text-on-surface">
                {ROLE_LABELS[user.role] || user.role}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 bg-surface-container rounded-xl p-3.5 text-on-surface-variant">
            <span className="material-symbols-outlined text-primary text-[18px] mt-0.5 shrink-0">
              info
            </span>
            <p className="font-caption text-caption leading-relaxed">
              Thông tin hồ sơ được quản lý tập trung bởi Quản trị viên nhà trường (chỉ xem). Nếu có sai sót, vui lòng liên hệ Quản trị viên để cập nhật.
            </p>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-outline-variant/30 flex justify-end bg-surface-container-low/40">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
