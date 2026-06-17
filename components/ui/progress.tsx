import { cn } from '@/lib/utils';

interface ProgressProps {
  value: number;
  max: number;
  className?: string;
  indicatorClassName?: string;
}

export function Progress({ value, max, className, indicatorClassName }: ProgressProps) {
  const percent = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;

  return (
    <div className={cn('w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100', className)}>
      <div
        className={cn('h-3 rounded-full transition-all duration-300 ease-out', indicatorClassName)}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
