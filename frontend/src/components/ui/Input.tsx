'use client';

import React from 'react';
import { knClasses } from '@/lib/design-tokens';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, id, className = '', ...props }: InputProps) {
  const inputId = id ?? (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : undefined);
  const errorId = inputId ? `${inputId}-error` : undefined;

  return (
    <div>
      {label && (
        <label
          htmlFor={inputId}
          className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid block mb-2"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={[knClasses.input, error ? 'border-hostile/50' : '', className].filter(Boolean).join(' ')}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      {error && errorId && (
        <p id={errorId} className="text-hostile text-body-sm mt-1">
          {error}
        </p>
      )}
    </div>
  );
}