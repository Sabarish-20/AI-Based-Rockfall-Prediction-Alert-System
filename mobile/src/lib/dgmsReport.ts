import type { IncidentEntry } from '@/state/incidentLog';
import type { CrewRow } from '@/state/crew';

/**
 * Formats the incident log into a DGMS-style summary sheet. In-app only --
 * per the spec's guardrail, this is explicitly a prototype report, not a
 * claim of DGMS certification or field validation.
 */
export function buildDgmsReport(params: {
  benchId: string;
  benchName: string;
  entries: IncidentEntry[];
  crewRows: CrewRow[];
  generatedAt: Date;
}): string {
  const { benchId, benchName, entries, crewRows, generatedAt } = params;

  const tierChanges = entries.filter((e) => e.kind === 'tier_change');
  const dispatches = entries.filter((e) => e.kind === 'alert_dispatch');
  const acks = entries.filter((e) => e.kind === 'acknowledgement');
  const inRunout = crewRows.filter((r) => r.inRunout);
  const unacknowledged = inRunout.filter((r) => !r.acknowledged);

  const lines: string[] = [];
  lines.push('PITGUARD INCIDENT SUMMARY (PROTOTYPE — NOT DGMS-CERTIFIED)');
  lines.push('='.repeat(56));
  lines.push(`Generated: ${generatedAt.toLocaleString()}`);
  lines.push(`Bench: ${benchId} — ${benchName}`);
  lines.push('');
  lines.push('TIER TRANSITIONS');
  lines.push('-'.repeat(56));
  if (tierChanges.length === 0) {
    lines.push('None recorded this run.');
  } else {
    for (const e of tierChanges) {
      lines.push(`  Day ${e.t_days.toFixed(3)}  ${e.message}`);
    }
  }
  lines.push('');
  lines.push('ALERT DISPATCHES');
  lines.push('-'.repeat(56));
  if (dispatches.length === 0) {
    lines.push('None recorded this run.');
  } else {
    for (const e of dispatches) {
      lines.push(`  Day ${e.t_days.toFixed(3)}  ${e.message}`);
    }
  }
  lines.push('');
  lines.push('CREW ACKNOWLEDGEMENT');
  lines.push('-'.repeat(56));
  lines.push(`  ${inRunout.length} personnel/vehicles in the runout zone`);
  lines.push(`  ${inRunout.length - unacknowledged.length} acknowledged, ${unacknowledged.length} pending at report time`);
  for (const e of acks) {
    lines.push(`  Day ${e.t_days.toFixed(3)}  ${e.message}`);
  }
  lines.push('');
  lines.push('This is a hackathon demonstration prototype. No accuracy, casualty,');
  lines.push('or certification figures are implied beyond what is shown above.');

  return lines.join('\n');
}
