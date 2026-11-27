'use client';

import React from 'react';

export interface PanelCloseButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
}

export function PanelCloseButton({
  label = 'Close panel',
  className = '',
  type = 'button',
  ...props
}: PanelCloseButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={[
        'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-body-mid transition-colors hover:bg-white/[0.06] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze cursor-pointer',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <svg
        className="h-3.5 w-3.5"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden="true"
      >
        <path strokeLinecap="round" d="M4 4l8 8M12 4l-8 8" />
      </svg>
    </button>
  );
}
