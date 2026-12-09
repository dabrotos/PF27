import * as React from 'react';
import {cn} from '../../lib/utils';

const TabsList = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({className, ...props}, ref) => (
    <div
      ref={ref}
      role="tablist"
      className={cn(
        'flex w-full max-w-full flex-wrap items-center gap-1.5 rounded-[22px] sm:rounded-[26px] border border-white/60 dark:border-white/30 bg-white/50 dark:bg-white/12 backdrop-blur-2xl p-1.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)] overflow-hidden',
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
        'inline-flex min-h-[38px] max-w-full min-w-0 items-center justify-center gap-1.5 rounded-[16px] sm:rounded-full px-3 sm:px-4 py-1.5 text-xs font-semibold text-center whitespace-normal break-words leading-snug transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] cursor-pointer [&_svg]:shrink-0',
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
