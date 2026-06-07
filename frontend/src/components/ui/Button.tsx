'use client';

import React from 'react';
import Link from 'next/link';
import { knClasses } from '@/lib/design-tokens';

export type ButtonVariant = 'primary' | 'outline' | 'outline-sm';

const variantClasses: Record<ButtonVariant, string> = {
  primary: knClasses.btnPrimary,
  outline: knClasses.btnOutline,
  'outline-sm': knClasses.btnOutlineSm,
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  href?: string;
  children: React.ReactNode;
}

export function Button({
  variant = 'outline',
  href,
  className = '',
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = [
    variantClasses[variant],
    'font-normal',
    disabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (href && !disabled) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  if (href && disabled) {
    return (
      <span className={classes} aria-disabled="true">
        {children}
      </span>
    );
  }

  return (
    <button type={type} className={classes} disabled={disabled} {...props}>
      {children}
    </button>
  );
}