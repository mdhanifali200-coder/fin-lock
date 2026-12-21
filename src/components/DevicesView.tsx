import React, { useMemo, useState } from 'react';
import {
  Search,
  Lock,
  Unlock,
  Receipt,
  MonitorSmartphone,
  SlidersHorizontal,
  Plus,
} from 'lucide-react';
import { DeviceRecord, DeviceStatus, Language } from '../lib/types';
import { STATUS_LABELS, UI_TEXT } from '../lib/i18n';
import { formatCurrency, formatImei, isDateOverdue } from '../lib/validation';
import { StatusLabel } from './StatusLabel';

interface DevicesViewProps {
  devices: DeviceRecord[];
  currencySymbol: string;
  language: Language;
  onSelectDevice: (device: DeviceRecord) => void;
  onQuickLockToggle: (device: DeviceRecord) => void;
  onOpenPayment: (device: DeviceRecord) => void;
  onPreviewDevice: (device: DeviceRecord) => void;
  onGoEnroll: () => void;
}

type StatusFilter = 'all' | DeviceStatus;

export const DevicesView: React.FC<DevicesViewProps> = ({
  devices,
  currencySymbol,
  language,
  onSelectDevice,
  onQuickLockToggle,
  onOpenPayment,
  onPreviewDevice,
  onGoEnroll,
}) => {
  const t = UI_TEXT[language];
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');

  const counts = useMemo(() => {
    const map: Record<StatusFilter, number> = {
      all: devices.length,
      active: 0,
      grace: 0,
      locked: 0,
      pending_enrollment: 0,
      released: 0,
    };
    devices.forEach((d) => {
      map[d.status] += 1;
    });
    return map;
  }, [devices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices.filter((d) => {
      if (filter !== 'all' && d.status !== filter) return false;
      if (!q) return true;
      return (
        d.imei1.includes(q) ||
        d.imei2.includes(q) ||
        d.customerName.toLowerCase().includes(q) ||
        d.customerPhone.toLowerCase().includes(q) ||
        d.brand.toLowerCase().includes(q) ||
        d.model.toLowerCase().includes(q)
      );
    });
  }, [devices, filter, search]);

  const tabs: { id: StatusFilter; label: string }[] = [
    { id: 'all', label: t.all },
    { id: 'locked', label: STATUS_LABELS[language].locked },
    { id: 'grace', label: STATUS_LABELS[language].grace },
    { id: 'active', label: STATUS_LABELS[language].active },
    { id: 'pending_enrollment', label: STATUS_LABELS[language].pending_enrollment },
    { id: 'released', label: STATUS_LABELS[language].released },
  ];

  return (
    <div className="space-y-4">
      {/* Toolbar: Search + Segmented Status Filters */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {tabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}{' '}
                <span className="font-mono tabular-nums text-slate-400 ml-1">
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900">
              {devices.length === 0 ? t.emptyDevicesTitle : 'No matching devices found'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {devices.length === 0
                ? 'Enroll your first smartphone IMEI to start managing lock states.'
                : 'Try adjusting your search term or status filter.'}
            </p>
            {devices.length === 0 && (
              <button
                type="button"
                onClick={onGoEnroll}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.enrollAction}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 whitespace-nowrap">Customer</th>
                  <th className="py-3 px-4 whitespace-nowrap">Device & IMEI</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 whitespace-nowrap">Next Due</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">EMI</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Balance</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((device) => {
                  const overdue =
                    device.status !== 'released' && isDateOverdue(device.nextDueDate);
                  return (
                    <tr
                      key={device.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onSelectDevice(device)}
                          className="text-left group cursor-pointer"
                        >
                          <p className="font-medium text-slate-900 group-hover:text-blue-700 transition-colors whitespace-nowrap">
                            {device.customerName}
                          </p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                            {device.customerPhone}
                          </p>
                        </button>
                      </td>

                      <td className="py-3 px-4">
                        <p className="text-slate-900 whitespace-nowrap">
                          {device.brand} {device.model}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {formatImei(device.imei1)}
                        </p>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusLabel status={device.status} language={language} />
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`font-mono text-xs tabular-nums ${
                            overdue ? 'text-red-700 font-semibold' : 'text-slate-600'
                          }`}
                        >
                          {device.status === 'released' ? 'Settled' : device.nextDueDate}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap font-mono text-xs tabular-nums text-slate-600">
                        {device.paidInstallments}/{device.totalInstallments}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap font-mono text-sm font-medium tabular-nums text-slate-900">
                        {formatCurrency(device.remainingBalance, currencySymbol)}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onPreviewDevice(device)}
                            title={t.previewScreen}
                            className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
                          >
                            <MonitorSmartphone className="w-3.5 h-3.5" />
                          </button>
                          {device.status !== 'released' && (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenPayment(device)}
                                title={t.recordPayment}
                                className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:text-emerald-700 hover:border-emerald-300 hover:bg-white transition-colors cursor-pointer"
                              >
                                <Receipt className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onQuickLockToggle(device)}
                                title={
                                  device.status === 'locked'
                                    ? t.unlockDevice
                                    : t.lockDevice
                                }
                                className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                                  device.status === 'locked'
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                                }`}
                              >
                                {device.status === 'locked' ? (
                                  <Unlock className="w-3.5 h-3.5" />
                                ) : (
                                  <Lock className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectDevice(device)}
                            title="Inspect QR, recovery key & policies"
                            className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
