'use client';

import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

interface BackgroundGradientProps {
  children: React.ReactNode;
  className?: string;
  containerClassName?: string;
  animate?: boolean;
}

export function BackgroundGradient({
  children,
  className,
  containerClassName,
  animate = true,
}: BackgroundGradientProps) {
  const variants = {
    initial: { backgroundPosition: '0 50%' },
    animate: { backgroundPosition: ['0 50%', '100% 50%', '0 50%'] },
  };

  return (
    <div className={cn('relative p-[2px] group', containerClassName)}>
      <motion.div
        variants={animate ? variants : undefined}
        initial={animate ? 'initial' : undefined}
        animate={animate ? 'animate' : undefined}
        transition={animate ? { duration: 5, repeat: Infinity, repeatType: 'reverse' } : undefined}
        style={{ backgroundSize: animate ? '400% 400%' : undefined }}
        className={cn(
          'absolute inset-0 rounded-2xl opacity-60 group-hover:opacity-100 transition-opacity duration-500 blur-[2px]',
          'bg-[radial-gradient(circle_farthest-side_at_0_100%,#f59e0b,transparent),radial-gradient(circle_farthest-side_at_100%_0,#fb923c,transparent),radial-gradient(circle_farthest-side_at_100%_100%,#f97316,transparent),radial-gradient(circle_farthest-side_at_0_0,#fbbf24,#d97706)]'
        )}
      />
      <div className={cn('relative rounded-2xl', className)}>{children}</div>
    </div>
  );
}
