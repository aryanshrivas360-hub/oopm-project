import React, { useEffect, useState } from 'react';
import { Building2, History, Plus, Trash2, UserCheck } from 'lucide-react';
import { api, ApiClientError } from '../api/client';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { Booking, Customer } from '../types/api';

const initialCustomerForm = {
  role: 'RegularCustomer' as 'RegularCustomer' | 'CorporateCustomer',
  name: '',
  email: '',
  phone: '',
  licenseNumber: '',
  address: '',
  loyaltyPoints: 0,
  companyName: '',
  gstNumber: '',
  creditLimit: 15000,
};

export const CustomersPage: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(initialCustomerForm);

  const [historyData, setHistoryData] = useState<{
    customer: Customer;
    bookings: Booking[];
  } | null>(null);

  const loadCustomers = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listCustomers();
      setCustomers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.createCustomer(form);
      setCreateOpen(false);
      setForm(initialCustomerForm);
      await loadCustomers();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(`[HTTP ${err.statusCode} • ${err.name}] ${err.message}`);
      }
    }
  };

  const handleViewHistory = async (id: string) => {
    setError(null);
    try {
      const data = await api.getCustomerDetails(id);
      setHistoryData(data);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(`[HTTP ${err.statusCode} • ${err.name}] ${err.message}`);
      }
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await api.deleteCustomer(id);
      await loadCustomers();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(`[HTTP ${err.statusCode} • ${err.name}] ${err.message}`);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Customers & Tiers</h2>
          <p className="text-sm text-slate-500">
            3-level inheritance: <code className="text-xs bg-slate-200 px-1 rounded">User → Customer → RegularCustomer / CorporateCustomer</code> with polymorphic discounts & duration caps.
          </p>
        </div>
        <button
          onClick={() => {
            setError(null);
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm self-start"
        >
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="text-xs font-semibold underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-500 text-sm">
          Loading customers...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {customers.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2.5 rounded-xl bg-slate-100 text-indigo-600">
                      {c.role === 'CorporateCustomer' ? (
                        <Building2 className="w-5 h-5" />
                      ) : (
                        <UserCheck className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{c.name}</h3>
                      <p className="text-xs text-slate-500">{c.email}</p>
                    </div>
                  </div>
                  <StatusBadge value={c.role} />
                </div>

                <div className="mt-4 bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs text-slate-600 space-y-1">
                  <p className="font-semibold text-indigo-700">{c.tierLabel}</p>
                  <p>
                    License: <span className="font-mono">{c.licenseNumber}</span>
                  </p>
                  <p>
                    Max Rental Limit: <strong>{c.maxAllowedDays} days</strong> • Tier
                    Discount: <strong>{(c.discountRate * 100).toFixed(0)}%</strong>
                  </p>
                  {c.role === 'RegularCustomer' && (
                    <p>Loyalty Points: {c.loyaltyPoints ?? 0} pts</p>
                  )}
                  {c.role === 'CorporateCustomer' && (
                    <p>
                      GST: <span className="font-mono">{c.gstNumber}</span> • Credit: $
                      {c.creditLimit?.toLocaleString()}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <div className="text-xs text-slate-500">
                  {c.totalBookings} bookings •{' '}
                  <span className="font-semibold text-slate-800">
                    ${c.totalSpent.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleViewHistory(c.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-indigo-50 text-xs font-medium text-slate-700 hover:text-indigo-700"
                  >
                    <History className="w-3.5 h-3.5" />
                    History
                  </button>
                  <button
                    onClick={() => handleDelete(c.id)}
                    title="Delete Customer"
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-500 hover:text-rose-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Customer Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Register Customer"
        subtitle="Instantiates RegularCustomer or CorporateCustomer via UserFactory."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Account Class
            </label>
            <select
              value={form.role}
              onChange={(e) =>
                setForm({
                  ...form,
                  role: e.target.value as 'RegularCustomer' | 'CorporateCustomer',
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              <option value="RegularCustomer">RegularCustomer (Max 14d)</option>
              <option value="CorporateCustomer">
                CorporateCustomer (10% Discount, Max 90d)
              </option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Full Name
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Phone
              </label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91-9876543210"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Driving License #
              </label>
              <input
                required
                value={form.licenseNumber}
                onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                placeholder="DL-MH12-2023001"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Address
            </label>
            <input
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          {form.role === 'RegularCustomer' ? (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Initial Loyalty Points (100+ unlocks 5% Silver discount)
              </label>
              <input
                type="number"
                min={0}
                value={form.loyaltyPoints}
                onChange={(e) =>
                  setForm({ ...form, loyaltyPoints: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3 bg-indigo-50/60 p-3 rounded-xl border border-indigo-100">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Company Name
                </label>
                <input
                  required
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  GST / Tax ID
                </label>
                <input
                  required
                  value={form.gstNumber}
                  onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Credit Limit ($)
                </label>
                <input
                  type="number"
                  value={form.creditLimit}
                  onChange={(e) =>
                    setForm({ ...form, creditLimit: Number(e.target.value) })
                  }
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
            >
              Create Customer
            </button>
          </div>
        </form>
      </Modal>

      {/* Customer Rental History Modal */}
      <Modal
        open={Boolean(historyData)}
        onClose={() => setHistoryData(null)}
        title={`Rental History • ${historyData?.customer.name}`}
        subtitle={historyData?.customer.tierLabel}
        maxWidth="max-w-2xl"
      >
        {historyData && historyData.bookings.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            This customer has not made any rental bookings yet.
          </p>
        ) : (
          <div className="space-y-3">
            {historyData?.bookings.map((b) => (
              <div
                key={b.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between text-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-800">
                      {b.id}
                    </span>
                    <StatusBadge value={b.status} />
                    <StatusBadge value={b.payment.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {b.days} day(s) • Strategy: {b.strategyType} • Started{' '}
                    {new Date(b.startDate).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right font-bold text-indigo-700">
                  ${b.totalAmount.toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};
