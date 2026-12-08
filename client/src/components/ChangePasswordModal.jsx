import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function ChangePasswordModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowOld(false);
      setShowNew(false);
      setShowConfirm(false);
      setSubmitting(false);
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!oldPassword || !newPassword || !confirmPassword) {
      setError('Vui lòng nhập đầy đủ các trường mật khẩu');
      return;
    }

    if (newPassword.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }

    if (newPassword === oldPassword) {
      setError('Mật khẩu mới phải khác mật khẩu hiện tại');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Xác nhận mật khẩu mới không khớp');
      return;
    }

    setSubmitting(true);
    try {
      await axiosClient.patch('/auth/change-password', {
        oldPassword,
        newPassword
      });
      onClose?.();
      logout();
      navigate('/login', {
        replace: true,
        state: {
          notice: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới.'
        }
      });
    } catch (err) {
      setError(
        err?.response?.data?.message || 'Không thể đổi mật khẩu. Vui lòng thử lại.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-title"
      onClick={() => !submitting && onClose?.()}
    >
      <div
        className="w-full max-w-md bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-outline-variant/30 flex items-center justify-between bg-surface-container-low/60">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-primary-container text-[22px]">
              key
            </span>
            <h2
              id="change-password-title"
              className="font-headline-sm text-headline-sm text-on-surface font-bold"
            >
              Đổi mật khẩu
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-error-container px-4 py-3 text-on-error-container font-body-sm text-body-sm"
            >
              <span className="material-symbols-outlined text-[18px] mt-0.5 shrink-0">
                error
              </span>
              <span>{error}</span>
            </div>
          ) : null}

          <div>
            <label
              htmlFor="old-password"
              className="block font-label-md text-label-md text-on-surface mb-1.5"
            >
              Mật khẩu hiện tại <span className="text-error">*</span>
            </label>
            <div className="relative">
              <input
                id="old-password"
                type={showOld ? 'text' : 'password'}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                disabled={submitting}
                autoComplete="current-password"
                placeholder="Nhập mật khẩu hiện tại"
                className="w-full rounded-xl bg-surface border border-outline-variant/60 pl-4 pr-11 py-2.5 font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              />
              <button
                type="button"
                onClick={() => setShowOld((v) => !v)}
                aria-label="Hiện hoặc ẩn mật khẩu hiện tại"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showOld ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-password"
              className="block font-label-md text-label-md text-on-surface mb-1.5"
            >
              Mật khẩu mới <span className="text-error">*</span>
            </label>
            <div className="relative">
              <input
                id="new-password"
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={submitting}
                autoComplete="new-password"
                placeholder="Tối thiểu 6 ký tự"
                className="w-full rounded-xl bg-surface border border-outline-variant/60 pl-4 pr-11 py-2.5 font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label="Hiện hoặc ẩn mật khẩu mới"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showNew ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="block font-label-md text-label-md text-on-surface mb-1.5"
            >
              Xác nhận mật khẩu mới <span className="text-error">*</span>
            </label>
            <div className="relative">
              <input
                id="confirm-password"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={submitting}
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu mới"
                className="w-full rounded-xl bg-surface border border-outline-variant/60 pl-4 pr-11 py-2.5 font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label="Hiện hoặc ẩn nhập lại mật khẩu"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showConfirm ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <p className="font-caption text-caption text-on-surface-variant">
            Sau khi đổi mật khẩu thành công, phiên đăng nhập hiện tại sẽ kết thúc để bảo mật tài khoản.
          </p>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface font-label-md text-label-md font-medium transition-colors disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <span>Xác nhận đổi mật khẩu</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
