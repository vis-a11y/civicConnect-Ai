import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-primary text-white hover:bg-primaryFocus shadow-[0_0_15px_rgba(13,148,136,0.4)]',
  success: 'bg-success text-white hover:bg-emerald-500 shadow-[0_0_15px_rgba(5,150,105,0.4)]',
  ai: 'bg-ai text-white hover:bg-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.4)]',
  outline: 'border border-white/20 bg-transparent hover:bg-white/5 text-white',
  ghost: 'bg-transparent hover:bg-white/10 text-gray-300 hover:text-white',
  danger: 'bg-danger text-white hover:bg-rose-500 shadow-[0_0_15px_rgba(225,29,72,0.4)]',
};

const SIZES = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 py-2 text-sm',
  lg: 'h-14 px-8 text-base',
};

export function Button({
  className = '',
  variant = 'primary',
  size = 'md',
  type = 'button',
  isLoading = false,
  disabled = false,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={isLoading || disabled}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-all focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 disabled:pointer-events-none ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
