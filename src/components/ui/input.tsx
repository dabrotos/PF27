import * as React from 'react';
import {cn} from '../../lib/utils';

const inputBaseClass =
  'flex w-full min-w-0 max-w-full rounded-2xl border border-slate-900/15 dark:border-white/25 bg-white/70 dark:bg-white/12 backdrop-blur-xl px-4 py-2 text-base lg:text-sm text-foreground placeholder:text-muted-foreground/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] transition-all duration-200 focus:border-primary focus:bg-white/85 dark:focus:bg-white/18 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({className, type, ...props}, ref) => {
  const isNativeDateOrTime =
    type === 'date' || type === 'time' || type === 'datetime-local';
  return (
    <input
      type={type}
      className={cn(
        inputBaseClass,
        'min-h-[40px]',
        isNativeDateOrTime &&
          'block box-border appearance-none px-3 sm:px-4 overflow-hidden',
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({className, ...props}, ref) => (
  <textarea
    className={cn(inputBaseClass, 'min-h-[84px]', className)}
    ref={ref}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({className, children, ...props}, ref) => (
  <select
    className={cn(inputBaseClass, 'liquid-select min-h-[40px] pr-9 cursor-pointer', className)}
    ref={ref}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export {Input, Textarea, Select};
