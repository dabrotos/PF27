import {Slot} from '@radix-ui/react-slot';
import {cva, type VariantProps} from 'class-variance-authority';
import * as React from 'react';
import {cn} from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.98] cursor-pointer disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_10px_24px_-8px_rgba(255,95,0,0.42)] hover:bg-[#FF731F]',
        secondary:
          'bg-slate-900/10 dark:bg-white/20 text-foreground border border-white/50 dark:border-white/25 backdrop-blur-xl hover:bg-slate-900/15 dark:hover:bg-white/25',
        outline:
          'border border-white/65 dark:border-white/30 bg-white/55 dark:bg-white/12 text-foreground backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)] hover:bg-white/80 dark:hover:bg-white/20 hover:border-white/85 dark:hover:border-white/50',
        ghost:
          'text-muted-foreground hover:bg-white/50 dark:hover:bg-white/12 hover:text-foreground',
        destructive:
          'border border-red-500/35 bg-red-500/15 text-red-700 dark:text-red-300 backdrop-blur-xl hover:bg-red-500/25',
        success:
          'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] hover:brightness-105',
      },
      size: {
        default: 'min-h-[40px] px-4 py-2',
        sm: 'min-h-[34px] px-3.5 py-1.5 text-xs',
        lg: 'min-h-[44px] px-5 py-2.5 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({className, variant, size, asChild = false, type = 'button', ...props}, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(buttonVariants({variant, size, className}))}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export {Button, buttonVariants};
