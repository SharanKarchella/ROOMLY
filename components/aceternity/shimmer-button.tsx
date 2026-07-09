'use client';

import React, { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface ShimmerButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  shimmerColor?: string;
  shimmerSize?: string;
  borderRadius?: string;
  shimmerDuration?: string;
  background?: string;
  className?: string;
  children?: React.ReactNode;
}

export function ShimmerButton({
  shimmerColor = '#ffffff55',
  shimmerSize = '0.1em',
  shimmerDuration = '2.5s',
  borderRadius = '9999px',
  background = 'hsl(var(--primary))',
  className,
  children,
  ...props
}: ShimmerButtonProps) {
  return (
    <button
      style={
        {
          '--shimmer-color': shimmerColor,
          '--shimmer-size': shimmerSize,
          '--shimmer-duration': shimmerDuration,
          '--border-radius': borderRadius,
          '--bg': background,
          borderRadius,
          background: 'var(--bg)',
        } as React.CSSProperties
      }
      className={cn(
        'group relative z-0 flex cursor-pointer items-center justify-center gap-2 overflow-hidden whitespace-nowrap px-6 py-3 text-white',
        'transition-shadow duration-300 ease-in-out hover:shadow-[0_0_25px_5px_rgba(245,158,11,0.35)]',
        '[background:var(--bg)]',
        className
      )}
      {...props}
    >
      {/* shimmer layer */}
      <div
        className={cn(
          'absolute inset-0 overflow-hidden',
          'before:absolute before:inset-0',
          'before:animate-[shimmer_var(--shimmer-duration)_linear_infinite]',
          'before:bg-[linear-gradient(90deg,transparent_0%,var(--shimmer-color)_50%,transparent_100%)]',
          'before:bg-[length:200%_100%]',
          'before:translate-x-[-100%]',
        )}
      />
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </button>
  );
}
