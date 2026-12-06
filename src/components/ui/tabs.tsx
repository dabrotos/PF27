import * as React from 'react';
import {cn} from '../../lib/utils';

const TabsList = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({className, ...props}, ref) => (
    <div
      ref={ref}
      role="tablist"
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-full border border-white/60 dark:border-white/30 bg-white/50 dark:bg-white/12 backdrop-blur-2xl p-1 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)]',
        className,
      )}
      {...props}
    />
  ),
);
TabsList.displayName = 'TabsList';

interface TabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({className, active = false, type = 'button', ...props}, ref) => (
    <button
      ref={ref}
      type={type}
      role="tab"
      aria-selected={active}
      data-state={active ? 'active' : 'inactive'}
      className={cn(
        'inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer',
        active
          ? 'bg-primary text-primary-foreground shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_16px_-4px_rgba(255,95,0,0.4)]'
          : 'text-muted-foreground hover:text-foreground hover:bg-white/45 dark:hover:bg-white/12',
        className,
      )}
      {...props}
    />
  ),
);
TabsTrigger.displayName = 'TabsTrigger';

export {TabsList, TabsTrigger};
