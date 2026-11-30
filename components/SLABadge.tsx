'use client';

import React from 'react';
import { Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { getReportSLA } from '@/lib/sla';

interface SLABadgeProps {
  category?: string;
  createdAt?: string | Date;
  status?: string;
  compact?: boolean;
}

export default function SLABadge({
  category = '',
  createdAt = new Date(),
  status = 'submitted',
  compact = false,
}: SLABadgeProps) {
  const sla = getReportSLA(category, createdAt, status);

  if (sla.badgeVariant === 'completed') {
    return (
      <span
        title={`Standard Charter SLA: ${sla.slaHours} hours`}
        className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
      >
        <CheckCircle2 className="w-3 h-3" />
        <span>SLA: {sla.slaHours}h ({sla.remainingFormatted})</span>
      </span>
    );
  }

  if (sla.badgeVariant === 'breached') {
    return (
      <span
        title={`Citizen Charter SLA of ${sla.slaHours}h has been breached. Auto-escalation flag active.`}
        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 animate-pulse"
      >
        <AlertTriangle className="w-3 h-3 text-rose-600 dark:text-rose-400 shrink-0" />
        <span>SLA Breached ({sla.remainingFormatted})</span>
      </span>
    );
  }

  if (sla.badgeVariant === 'warning') {
    return (
      <span
        title={`Citizen Charter SLA: ${sla.slaHours}h (${sla.remainingFormatted})`}
        className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30"
      >
        <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
        <span>SLA: {sla.remainingFormatted}</span>
      </span>
    );
  }

  // Safe
  return (
    <span
      title={`Standard Charter SLA: ${sla.slaHours}h total. Resolution target: ${sla.deadline.toLocaleDateString()}`}
      className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md bg-secondary text-muted-foreground border border-border/80"
    >
      <Clock className="w-3 h-3 shrink-0" />
      <span>SLA: {sla.remainingFormatted}</span>
    </span>
  );
}
