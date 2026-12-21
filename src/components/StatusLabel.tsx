import React from 'react';
import {
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  QrCode,
} from 'lucide-react';
import { DeviceStatus, Language } from '../lib/types';
import { STATUS_LABELS } from '../lib/i18n';

interface StatusLabelProps {
  status: DeviceStatus;
  language: Language;
  className?: string;
}

const STYLE_MAP: Record<DeviceStatus, { text: string; icon: React.ReactNode }> = {
  active: {
    text: 'text-emerald-700',
    icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
  },
  grace: {
    text: 'text-amber-700',
    icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
  },
  locked: {
    text: 'text-red-700',
    icon: <Lock className="w-3.5 h-3.5 shrink-0" />,
  },
  released: {
    text: 'text-slate-600',
    icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" />,
  },
  pending_enrollment: {
    text: 'text-blue-700',
    icon: <QrCode className="w-3.5 h-3.5 shrink-0" />,
  },
};

/**
 * Zero-pill status indicator: crisp unboxed typography + semantic icon + explicit label.
 */
export const StatusLabel: React.FC<StatusLabelProps> = ({
  status,
  language,
  className = '',
}) => {
  const cfg = STYLE_MAP[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${cfg.text} ${className}`}
    >
      {cfg.icon}
      <span>{STATUS_LABELS[language][status]}</span>
    </span>
  );
};
