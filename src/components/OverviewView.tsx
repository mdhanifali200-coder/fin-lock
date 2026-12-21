import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  Lock,
  Unlock,
  Plus,
  Database,
  ArrowRight,
  MonitorSmartphone,
  Receipt,
} from 'lucide-react';
import { DeviceRecord, LockEventRecord, Language, NavView } from '../lib/types';
import { EVENT_ACTION_LABELS, STATUS_LABELS, UI_TEXT } from '../lib/i18n';
import { formatCurrency, formatImei } from '../lib/validation';
import { StatusLabel } from './StatusLabel';

interface OverviewViewProps {
  devices: DeviceRecord[];
  events: LockEventRecord[];
  loading: boolean;
  seeding: boolean;
  currencySymbol: string;
  language: Language;
  onNavigate: (view: NavView) => void;
  onSeedDemo: () => Promise<void>;
  onQuickLockToggle: (device: DeviceRecord) => void;
  onOpenPayment: (device: DeviceRecord) => void;
  onPreviewDevice: (device: DeviceRecord) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  devices,
  events,
  loading,
  seeding,
  currencySymbol,
  language,
  onNavigate,
  onSeedDemo,
  onQuickLockToggle,
  onOpenPayment,
  onPreviewDevice,
}) => {
  const t = UI_TEXT[language];

  const stats = useMemo(() => {
    const lockedCount = devices.filter((d) => d.status === 'locked').length;
    const graceCount = devices.filter((d) => d.status === 'grace').length;
    const activeCount = devices.filter((d) => d.status === 'active').length;
    const pendingCount = devices.filter((d) => d.status === 'pending_enrollment').length;
    const releasedCount = devices.filter((d) => d.status === 'released').length;
    const totalCollected = devices.reduce(
      (sum, d) => sum + d.downPayment + d.paidAmount,
      0
    );
    const totalOutstanding = devices.reduce((sum, d) => sum + d.remainingBalance, 0);
    const totalFinanced = devices.reduce((sum, d) => sum + d.financedAmount, 0);

    return {
      total: devices.length,
      lockedCount,
      graceCount,
      activeCount,
      pendingCount,
      releasedCount,
      totalCollected,
      totalOutstanding,
      totalFinanced,
    };
  }, [devices]);

  const statusChartData = useMemo(
    () => [
      { name: STATUS_LABELS[language].active, count: stats.activeCount, fill: '#15803d' },
      { name: STATUS_LABELS[language].grace, count: stats.graceCount, fill: '#b45309' },
      { name: STATUS_LABELS[language].locked, count: stats.lockedCount, fill: '#b91c1c' },
      {
        name: STATUS_LABELS[language].pending_enrollment,
        count: stats.pendingCount,
        fill: '#1d4ed8',
      },
      { name: STATUS_LABELS[language].released, count: stats.releasedCount, fill: '#64748b' },
    ],
    [stats, language]
  );

  const attentionDevices = useMemo(
    () =>
      devices
        .filter((d) => d.status === 'locked' || d.status === 'grace')
        .sort((a, b) => (a.status === 'locked' ? -1 : 1) - (b.status === 'locked' ? -1 : 1))
        .slice(0, 5),
    [devices]
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="p-6 space-y-2 animate-pulse">
              <div className="h-3 w-24 bg-slate-200 rounded" />
              <div className="h-7 w-20 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
        <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (devices.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 sm:p-14 text-center max-w-2xl mx-auto mt-6">
        <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-5">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-semibold text-slate-900 text-balance">
          {t.emptyDevicesTitle}
        </h2>
        <p className="mt-2.5 text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
          {t.emptyDevicesBody}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('enroll')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.enrollAction}</span>
          </button>
          <button
            type="button"
            onClick={onSeedDemo}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Database className="w-4 h-4" />
            <span>{seeding ? 'Loading...' : t.loadDemoData}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 4-Column Flat KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">{t.metrics.enrolledDevices}</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-slate-900">
            {stats.total}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {stats.activeCount} active · {stats.releasedCount} released
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">{t.metrics.lockedNow}</p>
          <p
            className={`mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums ${
              stats.lockedCount > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {stats.lockedCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {stats.graceCount} grace · {stats.pendingCount} pending
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">{t.metrics.totalCollected}</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-emerald-700">
            {formatCurrency(stats.totalCollected, currencySymbol)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Down payments & settled EMIs
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">{t.metrics.outstanding}</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-slate-900">
            {formatCurrency(stats.totalOutstanding, currencySymbol)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            of {formatCurrency(stats.totalFinanced, currencySymbol)} financed
          </p>
        </div>
      </div>

      {/* Main Split: Portfolio Status Chart + Attention Queue */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Handset Lock Status
            </h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {stats.total} units
            </span>
          </div>
          <div className="flex-1 min-h-[240px]">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={statusChartData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={106}
                  tick={{ fontSize: 12, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Action Required — Locked & Grace
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('devices')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {attentionDevices.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm font-medium text-slate-900">
                No locked or overdue handsets
              </p>
              <p className="text-xs text-slate-500 mt-1">
                All enrolled devices are currently in good standing.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 -mx-6">
              {attentionDevices.map((device) => (
                <div
                  key={device.id}
                  className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {device.customerName}
                      </p>
                      <StatusLabel status={device.status} language={language} />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {device.brand} {device.model} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatImei(device.imei1)}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 mr-2">
                      {formatCurrency(device.remainingBalance, currencySymbol)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onPreviewDevice(device)}
                      title={t.previewScreen}
                      className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
                    >
                      <MonitorSmartphone className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPayment(device)}
                      title={t.recordPayment}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>Pay</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickLockToggle(device)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        device.status === 'locked'
                          ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                          : 'bg-red-700 hover:bg-red-800 text-white'
                      }`}
                    >
                      {device.status === 'locked' ? (
                        <>
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Unlock</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Lock</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Audit Events */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Recent Activity
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('audit')}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
          >
            <span>Full log</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {events.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">No events logged yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {events.slice(0, 6).map((evt) => (
              <div
                key={evt.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-sm"
              >
                <div className="min-w-0 flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-slate-900 whitespace-nowrap">
                    {EVENT_ACTION_LABELS[language][evt.action] || evt.action}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-600 text-xs truncate">{evt.note}</span>
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-400 shrink-0">
                  {evt.imei1}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
