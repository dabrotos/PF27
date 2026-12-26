import {Eye, EyeOff} from 'lucide-react';
import * as React from 'react';
import {cn} from '../../lib/utils';

const inputBaseClass =
  'flex w-full min-w-0 max-w-full rounded-2xl border border-slate-900/15 dark:border-white/25 bg-white/70 dark:bg-white/12 backdrop-blur-xl px-4 py-2 text-base lg:text-sm text-foreground placeholder:text-muted-foreground/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] transition-all duration-200 focus:border-primary focus:bg-white/85 dark:focus:bg-white/18 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({className, type, disabled, ...props}, ref) => {
  const [showPassword, setShowPassword] = React.useState(false);
  const isPassword = type === 'password';
  const isNativeDateOrTime =
    type === 'date' || type === 'time' || type === 'datetime-local';

  if (isPassword) {
    const isEn =
      typeof document !== 'undefined' &&
      document.documentElement.lang.toLowerCase().startsWith('en');
    const toggleLabel = showPassword
      ? isEn
        ? 'Hide password'
        : 'Скрыть пароль'
      : isEn
        ? 'Show password'
        : 'Показать пароль';

    return (
      <div className="relative w-full min-w-0">
        <input
          type={showPassword ? 'text' : 'password'}
          disabled={disabled}
          className={cn(inputBaseClass, 'min-h-[40px] pr-11', className)}
          ref={ref}
          {...props}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => setShowPassword((prev) => !prev)}
          aria-label={toggleLabel}
          aria-pressed={showPassword}
          title={toggleLabel}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground dark:hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
        >
          {showPassword ? (
            <EyeOff className="h-4 w-4 shrink-0" />
          ) : (
            <Eye className="h-4 w-4 shrink-0" />
          )}
        </button>
      </div>
    );
  }

  return (
    <input
      type={type}
      disabled={disabled}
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
