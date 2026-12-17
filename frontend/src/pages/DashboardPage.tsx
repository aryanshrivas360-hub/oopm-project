import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CarFront,
  DollarSign,
  RefreshCw,
  Wrench,
  Activity,
} from 'lucide-react';
import { api } from '../api/client';
import { InvoiceModal } from '../components/InvoiceModal';
import { StatusBadge } from '../components/StatusBadge';
import { Booking, DashboardSummary } from '../types/api';

interface DashboardPageProps {
  onNavigate: (tab: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Booking | null>(null);

  const loadSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getDashboardSummary();
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  if (loading && !summary) {
    return (
      <div className="p-8 text-center text-slate-500">
        Loading live telemetry from DriveFlow API...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-700 p-5 rounded-xl flex items-center justify-between">
        <span>{error}</span>
        <button
          onClick={loadSummary}
          className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-sm font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!summary) return null;

  const cards = [
    {
      title: 'Total Fleet Assets',
      value: summary.totalVehicles,
      sub: `${summary.availableVehicles} available to rent`,
      icon: CarFront,
      accent: 'bg-indigo-50 text-indigo-600',
    },
    {
      title: 'Active Rentals',
      value: summary.activeRentals + summary.overdueRentals,
      sub: `${summary.activeRentals} on-time • ${summary.returnedRentals} returned`,
      icon: Activity,
      accent: 'bg-sky-50 text-sky-600',
    },
    {
      title: 'Total Revenue & Penalties',
      value: `$${summary.totalRevenue.toFixed(2)}`,
      sub: `$${summary.collectedRevenue.toFixed(2)} collected • $${summary.totalPenalties.toFixed(2)} late fees`,
      icon: DollarSign,
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Overdue / Maintenance',
      value: summary.overdueRentals + summary.maintenanceVehicles,
      sub: `${summary.overdueRentals} overdue bookings • ${summary.maintenanceVehicles} in service`,
      icon: summary.overdueRentals > 0 ? AlertTriangle : Wrench,
      accent: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Operations Dashboard</h2>
          <p className="text-sm text-slate-500">
            Live fleet metrics computed from the OOP domain repository (`db.json`).
          </p>
        </div>
        <button
          onClick={loadSummary}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 shadow-sm transition self-start"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Live Data
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.title}
                </span>
                <div className={`p-2 rounded-xl ${card.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <p className="text-3xl font-bold text-slate-900 mt-3">{card.value}</p>
              <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Fleet Breakdown by Subtype */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Fleet Breakdown by Class</h3>
            <button
              onClick={() => onNavigate('fleet')}
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              Manage Fleet →
            </button>
          </div>
          <div className="space-y-4">
            {summary.fleetByType.map((row) => {
              const pct = row.total > 0 ? Math.round((row.available / row.total) * 100) : 0;
              return (
                <div key={row.type} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <StatusBadge value={row.type} />
                      <span className="font-medium text-slate-700">{row.total} units</span>
                    </div>
                    <span className="text-xs text-slate-500">
                      {row.available} avail • {row.rented} rented • {row.maintenance} maint
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 flex justify-between">
            <span>Pending Receivables</span>
            <span className="font-semibold text-amber-700">
              ${summary.pendingRevenue.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Recent Rental Bookings */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">Recent Rental Bookings</h3>
            <button
              onClick={() => onNavigate('rentals')}
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              View All Rentals →
            </button>
          </div>
          {summary.recentBookings.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No rental bookings recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-2.5 pr-3">Booking</th>
                    <th className="text-left py-2.5 pr-3">Customer</th>
                    <th className="text-left py-2.5 pr-3">Vehicle</th>
                    <th className="text-left py-2.5 pr-3">Status</th>
                    <th className="text-right py-2.5">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.recentBookings.map((b) => (
                    <tr
                      key={b.id}
                      onClick={() => setSelectedInvoice(b)}
                      className="hover:bg-slate-50 cursor-pointer transition"
                    >
                      <td className="py-3 pr-3 font-mono text-xs text-slate-700">
                        {b.id}
                      </td>
                      <td className="py-3 pr-3 font-medium text-slate-900">
                        {b.customerName}
                      </td>
                      <td className="py-3 pr-3 text-slate-600">
                        {b.vehicleLabel}{' '}
                        <span className="text-xs text-slate-400">({b.vehicleType})</span>
                      </td>
                      <td className="py-3 pr-3">
                        <StatusBadge value={b.status} />
                      </td>
                      <td className="py-3 text-right font-semibold text-slate-900">
                        ${b.totalAmount.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <InvoiceModal
        booking={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />
    </div>
  );
};
