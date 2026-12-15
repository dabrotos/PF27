import * as React from 'react';
import {cn} from '../../lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'matte' | 'framed';
  interactive?: boolean;
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({className, variant = 'default', interactive = false, ...props}, ref) => (
    <div
      ref={ref}
      className={cn(
        'isolate rounded-[28px] border border-white/65 dark:border-white/28 backdrop-blur-2xl liquid-glass text-card-foreground',
        variant === 'matte'
          ? 'bg-white/74 dark:bg-[#1C1F24]/70'
          : variant === 'framed'
            ? 'bg-white/65 dark:bg-white/15'
            : 'bg-white/60 dark:bg-white/12',
        interactive && 'liquid-glass-hover',
        className,
      )}
      {...props}
    />
  ),
);
Card.displayName = 'Card';

export {Card};
