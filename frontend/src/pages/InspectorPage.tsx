import React, { useEffect, useState } from 'react';
import {
  Cpu,
  GitBranch,
  Layers,
  Play,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { api, ApiClientError } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import {
  BackendErrorPayload,
  Booking,
  InspectorContextResponse,
  OverloadingInspectResponse,
  PolymorphismInspectResponse,
  PricingStrategyType,
} from '../types/api';

const EXCEPTION_SCENARIOS = [
  {
    id: 'RENT_ALREADY_RENTED',
    label: 'Rent Already-Rented Vehicle',
    expected: '409 ResourceUnavailableException',
    desc: 'Calls RentalService.createBooking() on a vehicle whose status is Rented.',
  },
  {
    id: 'INVALID_BOOKING_TRANSITION',
    label: 'Force Invalid State Transition',
    expected: '409 InvalidStateException',
    desc: 'Attempts Returned → Rented (or UnderMaintenance → Rented) on domain model.',
  },
  {
    id: 'MAINTENANCE_ON_RENTED',
    label: 'Maintain Rented Vehicle',
    expected: '409 InvalidStateException',
    desc: 'Calls Maintainable.scheduleMaintenance() on a currently Rented vehicle.',
  },
  {
    id: 'VALIDATION_NEGATIVE_RATE',
    label: 'Negative Base Daily Rate',
    expected: '400 ValidationException',
    desc: 'Passes baseDailyRate = -50 into VehicleFactory.createVehicle().',
  },
  {
    id: 'UNAUTHORIZED_CUSTOMER_DELETE',
    label: 'Customer Deletes Vehicle',
    expected: '403 UnauthorizedActionException',
    desc: 'Calls RegularCustomer.assertCanPerform("DELETE_VEHICLE").',
  },
  {
    id: 'RESOURCE_NOT_FOUND',
    label: 'Lookup Missing Booking ID',
    expected: '404 ResourceNotFoundException',
    desc: 'Queries RentalService.getBookingById("BKG-NON-EXISTENT-9999").',
  },
];

export const InspectorPage: React.FC = () => {
  const [context, setContext] = useState<InspectorContextResponse | null>(null);

  // 1. Runtime Polymorphism state
  const [polyDays, setPolyDays] = useState(4);
  const [polyLateDays, setPolyLateDays] = useState(2);
  const [polyResult, setPolyResult] = useState<PolymorphismInspectResponse | null>(
    null
  );

  // 2. Method Overloading state
  const [overloadVehId, setOverloadVehId] = useState('');
  const [overloadDays, setOverloadDays] = useState(5);
  const [overloadCode, setOverloadCode] = useState('DRIVE10');
  const [overloadIns, setOverloadIns] = useState(true);
  const [overloadResult, setOverloadResult] =
    useState<OverloadingInspectResponse | null>(null);

  // 3. Strategy Pattern state
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [activeBookingDetail, setActiveBookingDetail] = useState<Booking | null>(null);
  const [strategyError, setStrategyError] = useState<string | null>(null);

  // 4. Exception Demo state
  const [exceptionResult, setExceptionResult] = useState<{
    scenario: string;
    payload: BackendErrorPayload;
  } | null>(null);

  const loadContext = async () => {
    const ctx = await api.getInspectorContext();
    setContext(ctx);
    if (ctx.vehicles.length > 0 && !overloadVehId) {
      setOverloadVehId(ctx.vehicles[0].id);
    }
    const active = ctx.bookings.find((b) => b.status !== 'Returned') ?? ctx.bookings[0];
    if (active && !selectedBookingId) {
      setSelectedBookingId(active.id);
      const detail = await api.getBooking(active.id);
      setActiveBookingDetail(detail);
    }
  };

  useEffect(() => {
    loadContext().catch(() => {});
  }, []);

  const runPolymorphism = async () => {
    const res = await api.inspectPolymorphism(polyDays, polyLateDays);
    setPolyResult(res);
  };

  const runOverloading = async () => {
    const res = await api.inspectMethodOverloading({
      vehicleId: overloadVehId || undefined,
      days: overloadDays,
      discountCode: overloadCode,
      includeInsurance: overloadIns,
    });
    setOverloadResult(res);
  };

  const handleSelectBooking = async (id: string) => {
    setSelectedBookingId(id);
    setStrategyError(null);
    if (id) {
      const detail = await api.getBooking(id);
      setActiveBookingDetail(detail);
    }
  };

  const handleSwitchStrategy = async (strategyType: PricingStrategyType) => {
    if (!selectedBookingId) return;
    setStrategyError(null);
    try {
      const updated = await api.switchBookingStrategy(selectedBookingId, strategyType);
      setActiveBookingDetail(updated);
      await loadContext();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setStrategyError(
          `[HTTP ${err.statusCode} • ${err.name}] ${err.message}`
        );
      }
    }
  };

  const runExceptionScenario = async (scenario: string) => {
    try {
      await api.triggerExceptionScenario(scenario);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setExceptionResult({ scenario, payload: err.payload });
      }
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">OOP Logic Inspector</h2>
        <p className="text-sm text-slate-500">
          Live interactive verification lab calling real backend OOP classes, patterns, and domain exceptions—zero client-side simulation.
        </p>
      </div>

      {/* 1. Runtime Polymorphism */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                1. Runtime Polymorphism (Method Overriding)
              </h3>
              <p className="text-xs text-slate-500">
                Invokes the exact same `Billable` / `Vehicle` methods on `Car`, `Bike`, and `Truck` instances via `GET /api/inspector/polymorphism`.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500">
              Days:
              <input
                type="number"
                min={1}
                max={30}
                value={polyDays}
                onChange={(e) => setPolyDays(Number(e.target.value))}
                className="ml-1.5 w-14 px-2 py-1 border border-slate-200 rounded-lg text-sm"
              />
            </label>
            <label className="text-xs text-slate-500">
              Late Days:
              <input
                type="number"
                min={0}
                max={15}
                value={polyLateDays}
                onChange={(e) => setPolyLateDays(Number(e.target.value))}
                className="ml-1.5 w-14 px-2 py-1 border border-slate-200 rounded-lg text-sm"
              />
            </label>
            <button
              onClick={runPolymorphism}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              <Play className="w-3.5 h-3.5" />
              Dispatch Polymorphic Call
            </button>
          </div>
        </div>

        {polyResult && (
          <div className="space-y-4">
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="text-left px-4 py-2.5">Runtime Class</th>
                    <th className="text-left px-4 py-2.5">Vehicle</th>
                    <th className="text-right px-4 py-2.5">calculateRentalRate()</th>
                    <th className="text-right px-4 py-2.5">getSubtypeFee()</th>
                    <th className="text-right px-4 py-2.5">calculateInsuranceFee()</th>
                    <th className="text-right px-4 py-2.5">calculateLatePenalty()</th>
                    <th className="text-right px-4 py-2.5">Total w/ Insurance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {polyResult.results.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-indigo-700">
                        {r.concreteClass}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{r.label}</p>
                        <p className="text-xs text-slate-500">{r.specsSummary}</p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        ${r.polymorphicOutputs.calculateRentalRate.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        ${r.polymorphicOutputs.getSubtypeFee.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        ${r.polymorphicOutputs.calculateInsuranceFee.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right text-rose-600 font-medium">
                        ${r.polymorphicOutputs.calculateLatePenalty.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">
                        ${r.polymorphicOutputs.totalWithInsurance.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 2. Compile-time Polymorphism (Method Overloading) */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              2. Compile-Time Polymorphism (Method Overloading)
            </h3>
            <p className="text-xs text-slate-500">
              Compares <code className="bg-slate-100 px-1 rounded">calculateRentalCost(days)</code> vs <code className="bg-slate-100 px-1 rounded">calculateRentalCost(days, discountCode, includeInsurance)</code> on the backend `Vehicle` class.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Target Vehicle
            </label>
            <select
              value={overloadVehId}
              onChange={(e) => setOverloadVehId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {context?.vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Days</label>
            <input
              type="number"
              min={1}
              value={overloadDays}
              onChange={(e) => setOverloadDays(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Promo Code
            </label>
            <select
              value={overloadCode}
              onChange={(e) => setOverloadCode(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              <option value="DRIVE10">DRIVE10 (10%)</option>
              <option value="STUDENT15">STUDENT15 (15%)</option>
              <option value="VIP20">VIP20 (20%)</option>
              <option value="">None</option>
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-1.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={overloadIns}
                onChange={(e) => setOverloadIns(e.target.checked)}
              />
              Insurance
            </label>
            <button
              onClick={runOverloading}
              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
            >
              Invoke Overloads
            </button>
          </div>
        </div>

        {overloadResult && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="font-mono text-xs text-sky-700 font-semibold">
                {overloadResult.overloadOneCall}
              </p>
              <p className="text-xs text-slate-500 mt-1">Returns scalar number (base + subtype):</p>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                ${overloadResult.overloadOneResult.toFixed(2)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="font-mono text-xs text-indigo-700 font-semibold">
                {overloadResult.overloadTwoCall}
              </p>
              <pre className="mt-2 text-xs font-mono text-slate-700 overflow-x-auto">
                {JSON.stringify(overloadResult.overloadTwoResult, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </section>

      {/* 3. Strategy Pattern Live Switching */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <GitBranch className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              3. Strategy Pattern Live Switching
            </h3>
            <p className="text-xs text-slate-500">
              Swaps `PricingStrategy` on an existing `RentalBooking` in real time (`PATCH /api/bookings/:id/strategy`) and persists updated `InvoiceLineItem[]`.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <select
            value={selectedBookingId}
            onChange={(e) => handleSelectBooking(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white min-w-[260px]"
          >
            {context?.bookings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.id} [{b.status}] — Current: {b.strategyType} (${b.totalAmount.toFixed(2)})
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-2">
            {(
              [
                'StandardPricing',
                'WeekendSurgePricing',
                'CorporateDiscountPricing',
              ] as PricingStrategyType[]
            ).map((strat) => {
              const isActive = activeBookingDetail?.strategyType === strat;
              return (
                <button
                  key={strat}
                  onClick={() => handleSwitchStrategy(strat)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                    isActive
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {strat}
                </button>
              );
            })}
          </div>
        </div>

        {strategyError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-2.5 rounded-xl text-xs">
            {strategyError}
          </div>
        )}

        {activeBookingDetail && (
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <span>{activeBookingDetail.id}</span>
                <StatusBadge value={activeBookingDetail.status} />
                <span className="text-xs font-mono text-indigo-700">
                  Strategy: {activeBookingDetail.strategyType}
                </span>
              </div>
              <span className="text-lg font-bold text-indigo-700">
                Total: ${activeBookingDetail.totalAmount.toFixed(2)}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2">
              {activeBookingDetail.lineItems.map((li) => (
                <div
                  key={li.id}
                  className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs flex justify-between items-center"
                >
                  <span className="text-slate-700 truncate pr-2">{li.label}</span>
                  <span
                    className={`font-semibold ${
                      li.amount < 0 ? 'text-emerald-600' : 'text-slate-900'
                    }`}
                  >
                    {li.amount < 0
                      ? `-$${Math.abs(li.amount).toFixed(2)}`
                      : `$${li.amount.toFixed(2)}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 4. Custom Exceptions & State Machine */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              4. Custom Exceptions & State Machine Enforcement
            </h3>
            <p className="text-xs text-slate-500">
              Triggers real domain violations on the backend (`POST /api/inspector/exception-demo`) and prints the HTTP status + centralized JSON error response.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {EXCEPTION_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              onClick={() => runExceptionScenario(sc.id)}
              className="text-left p-4 rounded-xl border border-slate-200 hover:border-rose-300 hover:bg-rose-50/40 transition group"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-slate-900 group-hover:text-rose-800">
                  {sc.label}
                </span>
              </div>
              <span className="inline-block mt-1 text-[11px] font-mono bg-rose-100 text-rose-800 px-2 py-0.5 rounded">
                {sc.expected}
              </span>
              <p className="text-xs text-slate-500 mt-2">{sc.desc}</p>
            </button>
          ))}
        </div>

        {exceptionResult && (
          <div className="rounded-xl bg-slate-900 text-slate-100 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-rose-400">
                Triggered Scenario: {exceptionResult.scenario}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-600 text-white">
                HTTP {exceptionResult.payload.statusCode}
              </span>
            </div>
            <pre className="text-xs font-mono text-emerald-300 overflow-x-auto">
              {JSON.stringify({ success: false, error: exceptionResult.payload }, null, 2)}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
};
