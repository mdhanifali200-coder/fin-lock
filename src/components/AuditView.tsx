import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Language, LockEventAction, LockEventRecord } from '../lib/types';
import { EVENT_ACTION_LABELS } from '../lib/i18n';
import { formatImei } from '../lib/validation';

interface AuditViewProps {
  events: LockEventRecord[];
  language: Language;
}

const ACTION_OPTIONS: ('all' | LockEventAction)[] = [
  'all',
  'enrolled',
  'locked',
  'unlocked',
  'grace_started',
  'payment_recorded',
  'reminder_sent',
  'policy_updated',
  'recovery_key_rotated',
  'released',
];

export const AuditView: React.FC<AuditViewProps> = ({ events, language }) => {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<'all' | LockEventAction>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (actionFilter !== 'all' && e.action !== actionFilter) return false;
      if (!q) return true;
      return e.imei1.includes(q) || e.note.toLowerCase().includes(q);
    });
  }, [events, actionFilter, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search IMEI or event note..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) =>
            setActionFilter(e.target.value as 'all' | LockEventAction)
          }
          className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          {ACTION_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'all'
                ? 'All Event Types'
                : EVENT_ACTION_LABELS[language][opt] || opt}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900">No audit events found</p>
            <p className="text-xs text-slate-500 mt-1">
              Every device enrollment, lock, unlock, recovery key rotation, and payment is permanently recorded here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 whitespace-nowrap">Timestamp</th>
                  <th className="py-3 px-4 whitespace-nowrap">Event</th>
                  <th className="py-3 px-4 whitespace-nowrap">IMEI</th>
                  <th className="py-3 px-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((evt) => (
                  <tr key={evt.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                      {evt.createdAt
                        ? evt.createdAt.toDate().toLocaleString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Just now'}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-900 whitespace-nowrap">
                      {EVENT_ACTION_LABELS[language][evt.action] || evt.action}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                      {formatImei(evt.imei1)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{evt.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
