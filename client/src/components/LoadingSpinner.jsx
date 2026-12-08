import React from 'react';

export default function LoadingSpinner({
  text = 'Đang tải dữ liệu...',
  fullScreen = false
}) {
  const spinner = (
    <div className="flex flex-col items-center justify-center gap-3 py-8">
      <div
        className="h-10 w-10 animate-spin rounded-full border-4 border-primary-fixed border-t-primary-container"
        role="status"
        aria-label={text}
      />
      {text ? (
        <p className="font-body-sm text-body-sm text-on-surface-variant font-medium">
          {text}
        </p>
      ) : null}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-surface-container-low">
        {spinner}
      </div>
    );
  }

  return spinner;
}
