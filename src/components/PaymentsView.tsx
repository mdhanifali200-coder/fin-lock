import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Download, Search } from 'lucide-react';
import { DeviceRecord, PaymentMethod, PaymentRecord } from '../lib/types';
import { PAYMENT_METHOD_LABELS } from '../lib/i18n';
import { formatCurrency, formatImei, sanitizeCsvCell } from '../lib/validation';

interface PaymentsViewProps {
  payments: PaymentRecord[];
  devices: DeviceRecord[];
  currencySymbol: string;
  onRecordPaymentFor: (device: DeviceRecord) => void;
}

export const PaymentsView: React.FC<PaymentsViewProps> = ({
  payments,
  devices,
  currencySymbol,
  onRecordPaymentFor,
}) => {
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (methodFilter !== 'all' && p.method !== methodFilter) return false;
      if (!q) return true;
      return (
        p.customerName.toLowerCase().includes(q) ||
        p.imei1.includes(q) ||
        p.reference.toLowerCase().includes(q)
      );
    });
  }, [payments, methodFilter, search]);

  const methodChartData = useMemo(() => {
    const totals: Record<PaymentMethod, number> = {
      bkash: 0,
      nagad: 0,
      rocket: 0,
      cash: 0,
      bank: 0,
    };
    payments.forEach((p) => {
      totals[p.method] = (totals[p.method] || 0) + p.amount;
    });
    return (Object.keys(totals) as PaymentMethod[]).map((m) => ({
      name: PAYMENT_METHOD_LABELS[m],
      total: totals[m],
    }));
  }, [payments]);

  const totalRecorded = useMemo(
    () => filtered.reduce((sum, p) => sum + p.amount, 0),
    [filtered]
  );

  const payableDevices = useMemo(
    () => devices.filter((d) => d.status !== 'released' && d.remainingBalance > 0),
    [devices]
  );

  const handleExportCsv = () => {
    const header = [
      'Date',
      'Customer',
      'IMEI',
      'Installment #',
      'Method',
      'Reference',
      'Amount',
    ].join(',');
    const rows = filtered.map((p) => {
      const dateStr = p.paidAt ? p.paidAt.toDate().toISOString() : '';
      return [
        sanitizeCsvCell(dateStr),
        sanitizeCsvCell(p.customerName),
        sanitizeCsvCell(p.imei1),
        sanitizeCsvCell(p.installmentNumber),
        sanitizeCsvCell(PAYMENT_METHOD_LABELS[p.method] || p.method),
        sanitizeCsvCell(p.reference),
        sanitizeCsvCell(p.amount),
      ].join(',');
    });
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lockfin-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Recorded Installment Volume
            </p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-emerald-700">
              {formatCurrency(totalRecorded, currencySymbol)}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {filtered.length} transactions shown
            </p>
          </div>
          {payableDevices.length > 0 && (
            <div className="mt-6 pt-4 border-t border-slate-200">
              <label className="block text-xs font-medium text-slate-600 mb-2">
                Quick Payment Entry
              </label>
              <select
                defaultValue=""
                onChange={(e) => {
                  const found = payableDevices.find((d) => d.id === e.target.value);
                  if (found) {
                    onRecordPaymentFor(found);
                    e.target.value = '';
                  }
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="" disabled>
                  Select device to record EMI...
                </option>
                {payableDevices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.customerName} — {formatCurrency(d.remainingBalance, currencySymbol)} due
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-sm font-semibold text-slate-900 mb-4">
            Collections by Payment Method
          </h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart
              data={methodChartData}
              margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#f8fafc' }}
                formatter={(val: unknown) => [
                  formatCurrency(Number(val) || 0, currencySymbol),
                  'Collected',
                ]}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="total" fill="#1d4ed8" radius={[4, 4, 0, 0]} barSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filter & Export Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, IMEI or TrxID..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as 'all' | PaymentMethod)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">All Methods</option>
            {(['bkash', 'nagad', 'rocket', 'cash', 'bank'] as PaymentMethod[]).map((m) => (
              <option key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900">
              No installment payments recorded yet
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Record a payment from Devices or use the Quick Payment Entry selector above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Customer</th>
                  <th className="py-3 px-4 whitespace-nowrap">IMEI</th>
                  <th className="py-3 px-4 whitespace-nowrap">Method</th>
                  <th className="py-3 px-4 whitespace-nowrap">Reference</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">EMI #</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                      {p.paidAt
                        ? p.paidAt.toDate().toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : 'Just now'}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {p.customerName}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                      {formatImei(p.imei1)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {PAYMENT_METHOD_LABELS[p.method] || p.method}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {p.reference || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                      #{p.installmentNumber}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-sm font-semibold tabular-nums text-emerald-700 whitespace-nowrap">
                      {formatCurrency(p.amount, currencySymbol)}
                    </td>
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
