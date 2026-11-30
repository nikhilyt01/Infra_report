/**
 * Municipal Citizen's Charter & SLA (Service Level Agreement) Engine
 *
 * Real-world municipal standard resolution timeframes (Urban Local Bodies):
 * - Garbage & Sanitation: 12 Hours
 * - Traffic Signals: 12 Hours
 * - Water Supply & Drainage: 24 Hours
 * - Streetlights & Electrical: 24 Hours
 * - Roads & Potholes: 48 Hours
 * - Public Transport / Bus Shelters: 72 Hours
 * - Default Civil Infrastructure: 48 Hours
 */

export interface SLAInfo {
  slaHours: number;
  deadline: Date;
  isBreached: boolean;
  remainingHours: number;
  remainingFormatted: string;
  badgeVariant: 'safe' | 'warning' | 'breached' | 'completed';
}

export function getReportSLA(
  categoryName: string = '',
  createdAt: string | Date = new Date(),
  currentStatus: string = 'submitted'
): SLAInfo {
  const cat = (categoryName || '').toLowerCase();
  let slaHours = 48; // Default 48h civil standard

  if (cat.includes('garbage') || cat.includes('waste') || cat.includes('sanitation')) {
    slaHours = 12;
  } else if (cat.includes('traffic') || cat.includes('signal')) {
    slaHours = 12;
  } else if (cat.includes('water') || cat.includes('drainage') || cat.includes('sewage') || cat.includes('leak')) {
    slaHours = 24;
  } else if (cat.includes('street light') || cat.includes('light') || cat.includes('electrical')) {
    slaHours = 24;
  } else if (cat.includes('pothole') || cat.includes('road') || cat.includes('pavement')) {
    slaHours = 48;
  } else if (cat.includes('park') || cat.includes('garden') || cat.includes('tree')) {
    slaHours = 72;
  } else if (cat.includes('transport') || cat.includes('bus')) {
    slaHours = 72;
  }

  const createdTime = new Date(createdAt).getTime();
  const deadlineTime = createdTime + slaHours * 60 * 60 * 1000;
  const deadline = new Date(deadlineTime);

  // If already terminal (resolved / closed / rejected)
  if (['resolved', 'closed', 'rejected'].includes(currentStatus)) {
    return {
      slaHours,
      deadline,
      isBreached: false,
      remainingHours: 0,
      remainingFormatted: currentStatus === 'resolved' || currentStatus === 'closed' ? 'Met SLA' : 'Finalized',
      badgeVariant: 'completed',
    };
  }

  const now = Date.now();
  const diffMs = deadlineTime - now;
  const isBreached = diffMs <= 0;
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));

  let remainingFormatted = '';
  let badgeVariant: 'safe' | 'warning' | 'breached' = 'safe';

  if (isBreached) {
    badgeVariant = 'breached';
    const overdueHours = Math.abs(diffHours);
    if (overdueHours < 24) {
      remainingFormatted = `Overdue by ${overdueHours || 1}h`;
    } else {
      const days = Math.floor(overdueHours / 24);
      const rem = overdueHours % 24;
      remainingFormatted = `Overdue by ${days}d${rem > 0 ? ` ${rem}h` : ''}`;
    }
  } else {
    if (diffHours <= 12) {
      badgeVariant = 'warning';
    } else {
      badgeVariant = 'safe';
    }

    if (diffHours < 24) {
      remainingFormatted = `${diffHours || 1}h left`;
    } else {
      const days = Math.floor(diffHours / 24);
      const rem = diffHours % 24;
      remainingFormatted = `${days}d${rem > 0 ? ` ${rem}h` : ''} left`;
    }
  }

  return {
    slaHours,
    deadline,
    isBreached,
    remainingHours: diffHours,
    remainingFormatted,
    badgeVariant,
  };
}
