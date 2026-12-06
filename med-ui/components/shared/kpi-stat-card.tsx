'use client';

import type { ReactNode } from 'react';
import { cn } from 'cn';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export type KpiTone = 'default' | 'primary' | 'ok' | 'warning' | 'critical';

const TONE_STYLES: Record<
  KpiTone,
  {
    iconWrap: string;
    valueText: string;
    progressBar: string;
    activeRing: string;
  }
> = {
  default: {
    iconWrap: 'bg-muted text-muted-foreground',
    valueText: 'text-foreground',
    progressBar: 'bg-primary',
    activeRing: 'border-primary ring-2 ring-primary/25',
  },
  primary: {
    iconWrap: 'bg-primary/10 text-primary',
    valueText: 'text-primary',
    progressBar: 'bg-primary',
    activeRing: 'border-primary ring-2 ring-primary/25',
  },
  ok: {
    iconWrap: 'bg-status-ok/10 text-status-ok',
    valueText: 'text-status-ok',
    progressBar: 'bg-status-ok',
    activeRing: 'border-status-ok ring-2 ring-status-ok/25',
  },
  warning: {
    iconWrap: 'bg-status-warning/10 text-status-warning',
    valueText: 'text-status-warning',
    progressBar: 'bg-status-warning',
    activeRing: 'border-status-warning ring-2 ring-status-warning/25',
  },
  critical: {
    iconWrap: 'bg-status-critical/10 text-status-critical',
    valueText: 'text-status-critical',
    progressBar: 'bg-status-critical',
    activeRing: 'border-status-critical ring-2 ring-status-critical/25',
  },
};

export interface KpiStatCardProps {
  title: string;
  value: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  tone?: KpiTone;
  /** Percentage from 0 to 100 for a compact ratio bar below the value. */
  progressPercent?: number;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}

export function KpiStatCard({
  title,
  value,
  subtitle,
  icon,
  tone = 'default',
  progressPercent,
  active = false,
  onClick,
  className,
}: KpiStatCardProps) {
  const styles = TONE_STYLES[tone];
  const clampedProgress =
    typeof progressPercent === 'number' && Number.isFinite(progressPercent)
      ? Math.max(0, Math.min(100, progressPercent))
      : null;

  const cardBody = (
    <Card
      className={cn(
        'h-full gap-3 shadow-xs transition-all duration-150',
        onClick && 'cursor-pointer hover:border-primary/40 hover:shadow-sm',
        active && styles.activeRing,
        className,
      )}
    >
      <CardHeader className="pb-0">
        <CardDescription className="text-xs font-medium tracking-wide uppercase">
          {title}
        </CardDescription>
        {icon ? (
          <CardAction>
            <div
              className={cn(
                'flex size-8 items-center justify-center rounded-lg',
                styles.iconWrap,
              )}
            >
              {icon}
            </div>
          </CardAction>
        ) : null}
        <CardTitle
          className={cn(
            'pt-1 text-2xl font-semibold tracking-tight tabular-nums',
            styles.valueText,
          )}
        >
          {value}
        </CardTitle>
      </CardHeader>

      {(clampedProgress !== null || subtitle) ? (
        <CardContent className="flex flex-col gap-2 pt-0">
          {clampedProgress !== null ? (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-300',
                  styles.progressBar,
                )}
                style={{ width: `${clampedProgress}%` }}
              />
            </div>
          ) : null}
          {subtitle ? (
            <p className="text-xs text-muted-foreground tabular-nums">
              {subtitle}
            </p>
          ) : null}
        </CardContent>
      ) : null}
    </Card>
  );

  if (!onClick) {
    return cardBody;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="w-full rounded-xl text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {cardBody}
    </button>
  );
}
