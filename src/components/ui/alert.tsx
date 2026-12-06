import {cva, type VariantProps} from 'class-variance-authority';
import * as React from 'react';
import {cn} from '../../lib/utils';

const alertVariants = cva(
  'flex items-start gap-2.5 rounded-2xl border p-3.5 text-sm backdrop-blur-xl',
  {
    variants: {
      variant: {
        default: 'border-white/60 dark:border-white/25 bg-white/55 dark:bg-white/12 text-foreground',
        destructive:
          'border-red-500/40 bg-red-500/15 text-red-900 dark:text-red-200',
        success:
          'border-emerald-500/40 bg-emerald-500/15 text-emerald-950 dark:text-emerald-200',
        warning:
          'border-amber-500/45 bg-amber-500/15 text-foreground',
        info: 'border-primary/40 bg-primary/15 text-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

const Alert = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>
>(({className, variant, ...props}, ref) => (
  <div
    ref={ref}
    role="alert"
    className={cn(alertVariants({variant}), className)}
    {...props}
  />
));
Alert.displayName = 'Alert';

const AlertDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({className, ...props}, ref) => (
  <div ref={ref} className={cn('leading-relaxed', className)} {...props} />
));
AlertDescription.displayName = 'AlertDescription';

export {Alert, AlertDescription};
