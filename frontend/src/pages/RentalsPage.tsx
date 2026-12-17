import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  FileText,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { api, ApiClientError } from '../api/client';
import { InvoiceModal } from '../components/InvoiceModal';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import {
  Booking,
  Customer,
  PaymentMethod,
  PricingStrategyType,
  Vehicle,
} from '../types/api';

export const RentalsPage: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create Booking Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    customerId: '',
    vehicleId: '',
    strategyType: 'StandardPricing' as PricingStrategyType,
    days: 3,
    includeInsurance: true,
    discountCode: '',
    paymentMethod: 'Card' as PaymentMethod,
  });

  // Return Vehicle Modal
  const [returnTarget, setReturnTarget] = useState<Booking | null>(null);
  const [returnForm, setReturnForm] = useState({
    lateDays: 0,
    addedKm: 120,
    paymentMethod: 'Card' as PaymentMethod,
    settlePayment: true,
  });

  // Invoice Modal
  const [invoiceTarget, setInvoiceTarget] = useState<Booking | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bData, cData, vData] = await Promise.all([
        api.listBookings(statusFilter),
        api.listCustomers(),
        api.listVehicles(),
      ]);
      setBookings(bData);
      setCustomers(cData);
      setVehicles(vData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load rentals.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreateModal = () => {
    const firstAvail = vehicles.find((v) => v.status === 'Available');
    setBookingForm({
      customerId: customers[0]?.id ?? '',
      vehicleId: firstAvail?.id ?? vehicles[0]?.id ?? '',
      strategyType: 'StandardPricing',
      days: 3,
      includeInsurance: true,
      discountCode: '',
      paymentMethod: 'Card',
    });
    setError(null);
    setCreateOpen(true);
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const created = await api.createBooking({
        customerId: bookingForm.customerId,
        vehicleId: bookingForm.vehicleId,
        strategyType: bookingForm.strategyType,
        days: Number(bookingForm.days),
        includeInsurance: bookingForm.includeInsurance,
        discountCode: bookingForm.discountCode.trim() || null,
        paymentMethod: bookingForm.paymentMethod,
      });
      setCreateOpen(false);
      await loadAll();
      setInvoiceTarget(created);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(`[HTTP ${err.statusCode} • ${err.name}] ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to create booking.');
      }
    }
  };

  const handleStrategyChange = async (
    bookingId: string,
    strategyType: PricingStrategyType
  ) => {
    setError(null);
    try {
      await api.switchBookingStrategy(bookingId, strategyType);
      await loadAll();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(`[HTTP ${err.statusCode} • ${err.name}] ${err.message}`);
      }
    }
  };

  const handleMarkOverdue = async (bookingId: string) => {
    setError(null);
    try {
      await api.markBookingOverdue(bookingId, 2);
      await loadAll();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(`[HTTP ${err.statusCode} • ${err.name}] ${err.message}`);
      }
    }
  };

  const handleProcessReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    setError(null);
    try {
      const updated = await api.processBookingReturn(returnTarget.id, {
        lateDays: Number(returnForm.lateDays),
        addedKm: Number(returnForm.addedKm),
        paymentMethod: returnForm.paymentMethod,
        settlePayment: returnForm.settlePayment,
      });
      setReturnTarget(null);
      await loadAll();
      setInvoiceTarget(updated);
    } catch (err) {
      setReturnTarget(null);
      if (err instanceof ApiClientError) {
        setError(`[HTTP ${err.statusCode} • ${err.name}] ${err.message}`);
      }
    }
  };

  const handleSettlePayment = async (bookingId: string) => {
    const updated = await api.settleBookingPayment(bookingId);
    setInvoiceTarget(updated);
    await loadAll();
  };

  const handleDeleteBooking = async (bookingId: string) => {
    setError(null);
    try {
      await api.deleteBooking(bookingId);
      await loadAll();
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
          <h2 className="text-2xl font-bold text-slate-900">Rentals & Billing</h2>
          <p className="text-sm text-slate-500">
            Enforces state transitions (<code className="text-xs bg-slate-200 px-1 rounded">Rented → Overdue → Returned</code>), PricingStrategy, and itemized invoicing.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition self-start"
        >
          <Plus className="w-4 h-4" />
          New Rental Booking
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

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2">
        {['All', 'Rented', 'Overdue', 'Returned'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-xl text-sm font-medium border transition ${
              statusFilter === st
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500 text-sm">Loading bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500 text-sm">
          No bookings found for status "{statusFilter}".
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-3">Booking</th>
                  <th className="text-left px-4 py-3">Customer</th>
                  <th className="text-left px-4 py-3">Vehicle</th>
                  <th className="text-left px-4 py-3">Strategy</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-right px-4 py-3">Total</th>
                  <th className="text-right px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-semibold text-slate-800">
                        {b.id}
                      </span>
                      <p className="text-xs text-slate-500">
                        {b.days}d{b.lateDays > 0 ? ` (+${b.lateDays}d late)` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{b.customerName}</p>
                      <p className="text-xs text-slate-500">{b.customerRole}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{b.vehicleLabel}</p>
                      <p className="text-xs text-slate-500 font-mono">{b.vehiclePlate}</p>
                    </td>
                    <td className="px-4 py-3">
                      {b.status !== 'Returned' ? (
                        <select
                          value={b.strategyType}
                          onChange={(e) =>
                            handleStrategyChange(
                              b.id,
                              e.target.value as PricingStrategyType
                            )
                          }
                          className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white"
                        >
                          <option value="StandardPricing">StandardPricing</option>
                          <option value="WeekendSurgePricing">WeekendSurgePricing</option>
                          <option value="CorporateDiscountPricing">
                            CorporateDiscountPricing
                          </option>
                        </select>
                      ) : (
                        <span className="text-xs text-slate-600">{b.strategyType}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1 items-start">
                        <StatusBadge value={b.status} />
                        <StatusBadge value={b.payment.status} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      ${b.totalAmount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setInvoiceTarget(b)}
                          title="View Invoice"
                          className="p-2 rounded-lg border border-slate-200 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                        {b.status === 'Rented' && (
                          <button
                            onClick={() => handleMarkOverdue(b.id)}
                            title="Simulate Overdue (+2 late days)"
                            className="p-2 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-600 hover:text-rose-700"
                          >
                            <AlertCircle className="w-4 h-4" />
                          </button>
                        )}
                        {b.status !== 'Returned' && (
                          <button
                            onClick={() => {
                              setReturnTarget(b);
                              setReturnForm({
                                lateDays: b.lateDays,
                                addedKm: b.days * 70,
                                paymentMethod: b.payment.method,
                                settlePayment: true,
                              });
                            }}
                            title="Process Vehicle Return"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Return
                          </button>
                        )}
                        {b.status === 'Returned' && (
                          <button
                            onClick={() => handleDeleteBooking(b.id)}
                            title="Delete Archived Booking"
                            className="p-2 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-500 hover:text-rose-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Booking Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Rental Booking"
        subtitle="Business rules (availability, max days, discounts) are enforced in RentalBooking.create()."
      >
        <form onSubmit={handleCreateBooking} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Customer
            </label>
            <select
              required
              value={bookingForm.customerId}
              onChange={(e) =>
                setBookingForm({ ...bookingForm, customerId: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.role} • max {c.maxAllowedDays}d)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Vehicle (Selecting a rented/maintenance vehicle tests backend 409 error!)
            </label>
            <select
              required
              value={bookingForm.vehicleId}
              onChange={(e) =>
                setBookingForm({ ...bookingForm, vehicleId: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.brand} {v.model} ({v.type}) — ${v.baseDailyRate}/day [{v.status}]
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Pricing Strategy
              </label>
              <select
                value={bookingForm.strategyType}
                onChange={(e) =>
                  setBookingForm({
                    ...bookingForm,
                    strategyType: e.target.value as PricingStrategyType,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="StandardPricing">StandardPricing (0%)</option>
                <option value="WeekendSurgePricing">WeekendSurgePricing (+20%)</option>
                <option value="CorporateDiscountPricing">
                  CorporateDiscountPricing (-15%)
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Duration (Days)
              </label>
              <input
                type="number"
                required
                min={1}
                value={bookingForm.days}
                onChange={(e) =>
                  setBookingForm({ ...bookingForm, days: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Promo Code (Optional: DRIVE10, STUDENT15, VIP20)
              </label>
              <input
                value={bookingForm.discountCode}
                onChange={(e) =>
                  setBookingForm({ ...bookingForm, discountCode: e.target.value })
                }
                placeholder="DRIVE10"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Payment Method
              </label>
              <select
                value={bookingForm.paymentMethod}
                onChange={(e) =>
                  setBookingForm({
                    ...bookingForm,
                    paymentMethod: e.target.value as PaymentMethod,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="Card">Card</option>
                <option value="UPI">UPI</option>
                <option value="CorporateCredit">Corporate Credit</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={bookingForm.includeInsurance}
              onChange={(e) =>
                setBookingForm({ ...bookingForm, includeInsurance: e.target.checked })
              }
            />
            Include Comprehensive Vehicle Protection Insurance
          </label>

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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
            >
              <ArrowRightLeft className="w-4 h-4" />
              Confirm & Generate Invoice
            </button>
          </div>
        </form>
      </Modal>

      {/* Process Return Modal */}
      <Modal
        open={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        title={`Process Vehicle Return • ${returnTarget?.id}`}
        subtitle={`${returnTarget?.vehicleLabel} (${returnTarget?.vehicleType})`}
      >
        <form onSubmit={handleProcessReturn} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Overdue / Late Days
              </label>
              <input
                type="number"
                min={0}
                value={returnForm.lateDays}
                onChange={(e) =>
                  setReturnForm({ ...returnForm, lateDays: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Distance Driven (km)
              </label>
              <input
                type="number"
                min={0}
                value={returnForm.addedKm}
                onChange={(e) =>
                  setReturnForm({ ...returnForm, addedKm: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={returnForm.settlePayment}
              onChange={(e) =>
                setReturnForm({ ...returnForm, settlePayment: e.target.checked })
              }
            />
            Settle final payment immediately on return
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReturnTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium"
            >
              <CheckCircle2 className="w-4 h-4" />
              Complete Return & Finalize Invoice
            </button>
          </div>
        </form>
      </Modal>

      <InvoiceModal
        booking={invoiceTarget}
        onClose={() => setInvoiceTarget(null)}
        onSettlePayment={handleSettlePayment}
      />
    </div>
  );
};
