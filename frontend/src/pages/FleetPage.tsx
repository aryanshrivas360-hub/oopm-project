import React, { useCallback, useEffect, useState } from 'react';
import {
  ClipboardList,
  Edit3,
  Plus,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { api, ApiClientError } from '../api/client';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { Vehicle, VehicleType } from '../types/api';

interface FleetPageProps {
  activeActorId: string;
}

const emptyForm = {
  type: 'Car' as VehicleType,
  brand: '',
  model: '',
  year: 2024,
  licensePlate: '',
  baseDailyRate: 60,
  mileageKm: 0,
  seats: 5,
  transmission: 'Automatic' as 'Automatic' | 'Manual',
  fuelType: 'Petrol' as 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid',
  engineCc: 150,
  hasGear: true,
  bikeType: 'Commuter' as 'Cruiser' | 'Sport' | 'Commuter',
  payloadTons: 4,
  axles: 2,
  hasRefrigeration: false,
};

export const FleetPage: React.FC<FleetPageProps> = ({ activeActorId }) => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Add / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  // Maintenance Modal
  const [maintTarget, setMaintTarget] = useState<Vehicle | null>(null);
  const [maintForm, setMaintForm] = useState({
    description: 'Scheduled periodic service & brake inspection',
    cost: 85,
    technician: 'DriveFlow Workshop',
    notes: 'Inspection passed and vehicle cleared for service',
  });

  // Logs Modal
  const [logsTarget, setLogsTarget] = useState<Vehicle | null>(null);

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listVehicles({
        type: typeFilter,
        status: statusFilter,
        search,
      });
      setVehicles(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load fleet.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter, search]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setEditingId(v.id);
    setForm({
      ...emptyForm,
      type: v.type,
      brand: v.brand,
      model: v.model,
      year: v.year,
      licensePlate: v.licensePlate,
      baseDailyRate: v.baseDailyRate,
      mileageKm: v.mileageKm,
      seats: v.seats ?? 5,
      transmission: v.transmission ?? 'Automatic',
      fuelType: v.fuelType ?? 'Petrol',
      engineCc: v.engineCc ?? 150,
      hasGear: v.hasGear ?? true,
      bikeType: v.bikeType ?? 'Commuter',
      payloadTons: v.payloadTons ?? 4,
      axles: v.axles ?? 2,
      hasRefrigeration: v.hasRefrigeration ?? false,
    });
    setError(null);
    setFormOpen(true);
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (editingId) {
        await api.updateVehicle(editingId, form, activeActorId);
      } else {
        await api.createVehicle(form, activeActorId);
      }
      setFormOpen(false);
      await loadVehicles();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(`[HTTP ${err.statusCode} • ${err.name}] ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : 'Operation failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (v: Vehicle) => {
    setError(null);
    try {
      await api.deleteVehicle(v.id, activeActorId);
      await loadVehicles();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(`[HTTP ${err.statusCode} • ${err.name}] ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to delete vehicle.');
      }
    }
  };

  const handleToggleMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintTarget) return;
    setError(null);
    try {
      await api.toggleMaintenance(
        maintTarget.id,
        maintTarget.status === 'UnderMaintenance'
          ? { notes: maintForm.notes }
          : {
              description: maintForm.description,
              cost: Number(maintForm.cost),
              technician: maintForm.technician,
            },
        activeActorId
      );
      setMaintTarget(null);
      await loadVehicles();
    } catch (err) {
      setMaintTarget(null);
      if (err instanceof ApiClientError) {
        setError(`[HTTP ${err.statusCode} • ${err.name}] ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to toggle maintenance.');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Fleet Management</h2>
          <p className="text-sm text-slate-500">
            Vehicles instantiated via <code className="text-xs bg-slate-200 px-1.5 py-0.5 rounded">VehicleFactory</code> (`Car`, `Bike`, `Truck`) with composed `MaintenanceLog[]`.
          </p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition self-start"
        >
          <Plus className="w-4 h-4" />
          Add Vehicle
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

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by brand, model, license plate, or ID..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="All">All Types</option>
          <option value="Car">Car</option>
          <option value="Bike">Bike</option>
          <option value="Truck">Truck</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="All">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Rented">Rented</option>
          <option value="UnderMaintenance">Under Maintenance</option>
        </select>
      </div>

      {/* Vehicle Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-500 text-sm">Loading fleet...</div>
      ) : vehicles.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500 text-sm">
          No vehicles match the active filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {vehicles.map((v) => (
            <div
              key={v.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={v.type} />
                      <StatusBadge value={v.status} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-2">
                      {v.brand} {v.model}
                    </h3>
                    <p className="text-xs text-slate-500 font-mono">
                      {v.licensePlate} • {v.year} • {v.id}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-bold text-indigo-700">
                      ${v.baseDailyRate}
                    </span>
                    <span className="block text-xs text-slate-400">/ day</span>
                  </div>
                </div>

                <div className="mt-4 bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs text-slate-600 space-y-1">
                  <p className="font-medium text-slate-800">{v.specsSummary}</p>
                  <p>
                    Odometer: {v.mileageKm.toLocaleString()} km
                    {v.needsService && (
                      <span className="ml-2 text-amber-600 font-semibold">
                        • Service Recommended
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
                <button
                  onClick={() => setLogsTarget(v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-indigo-600"
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  Logs ({v.maintenanceLogs.length})
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setMaintTarget(v)}
                    title="Toggle Maintenance Mode"
                    className="p-2 rounded-lg border border-slate-200 hover:bg-amber-50 hover:border-amber-200 text-slate-600 hover:text-amber-700 transition"
                  >
                    <Wrench className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openEdit(v)}
                    title="Edit Vehicle"
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(v)}
                    title="Delete Vehicle"
                    className="p-2 rounded-lg border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-700 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Vehicle Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Vehicle' : 'Add New Vehicle (VehicleFactory)'}
        subtitle="Validations run inside Vehicle & subclass setters on the backend."
      >
        <form onSubmit={handleSaveVehicle} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Vehicle Type
              </label>
              <select
                disabled={Boolean(editingId)}
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value as VehicleType })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white disabled:bg-slate-100"
              >
                <option value="Car">Car</option>
                <option value="Bike">Bike</option>
                <option value="Truck">Truck</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                License Plate
              </label>
              <input
                required
                value={form.licensePlate}
                onChange={(e) => setForm({ ...form, licensePlate: e.target.value })}
                placeholder="MH12XY9988"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Brand
              </label>
              <input
                required
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="Honda"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Model
              </label>
              <input
                required
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                placeholder="City ZX"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Year
              </label>
              <input
                type="number"
                required
                value={form.year}
                onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Base Rate ($/day)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={form.baseDailyRate}
                onChange={(e) =>
                  setForm({ ...form, baseDailyRate: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Mileage (km)
              </label>
              <input
                type="number"
                required
                value={form.mileageKm}
                onChange={(e) =>
                  setForm({ ...form, mileageKm: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {/* Subtype Specific Fields */}
          {form.type === 'Car' && (
            <div className="grid grid-cols-3 gap-3 bg-sky-50/60 p-3 rounded-xl border border-sky-100">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Seats
                </label>
                <input
                  type="number"
                  value={form.seats}
                  onChange={(e) => setForm({ ...form, seats: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Transmission
                </label>
                <select
                  value={form.transmission}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      transmission: e.target.value as 'Automatic' | 'Manual',
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Automatic">Automatic</option>
                  <option value="Manual">Manual</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Fuel Type
                </label>
                <select
                  value={form.fuelType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      fuelType: e.target.value as
                        | 'Petrol'
                        | 'Diesel'
                        | 'Electric'
                        | 'Hybrid',
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Petrol">Petrol</option>
                  <option value="Diesel">Diesel</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Electric">Electric</option>
                </select>
              </div>
            </div>
          )}

          {form.type === 'Bike' && (
            <div className="grid grid-cols-3 gap-3 bg-violet-50/60 p-3 rounded-xl border border-violet-100">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Engine (cc)
                </label>
                <input
                  type="number"
                  value={form.engineCc}
                  onChange={(e) =>
                    setForm({ ...form, engineCc: Number(e.target.value) })
                  }
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Bike Category
                </label>
                <select
                  value={form.bikeType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      bikeType: e.target.value as 'Cruiser' | 'Sport' | 'Commuter',
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Commuter">Commuter</option>
                  <option value="Cruiser">Cruiser</option>
                  <option value="Sport">Sport</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 mt-5">
                <input
                  type="checkbox"
                  checked={form.hasGear}
                  onChange={(e) => setForm({ ...form, hasGear: e.target.checked })}
                />
                Manual Gear
              </label>
            </div>
          )}

          {form.type === 'Truck' && (
            <div className="grid grid-cols-3 gap-3 bg-orange-50/60 p-3 rounded-xl border border-orange-100">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Payload (Tons)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={form.payloadTons}
                  onChange={(e) =>
                    setForm({ ...form, payloadTons: Number(e.target.value) })
                  }
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Axles
                </label>
                <input
                  type="number"
                  value={form.axles}
                  onChange={(e) => setForm({ ...form, axles: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 mt-5">
                <input
                  type="checkbox"
                  checked={form.hasRefrigeration}
                  onChange={(e) =>
                    setForm({ ...form, hasRefrigeration: e.target.checked })
                  }
                />
                Refrigerated
              </label>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-50"
            >
              {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Create Vehicle'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Maintenance Toggle Modal */}
      <Modal
        open={Boolean(maintTarget)}
        onClose={() => setMaintTarget(null)}
        title={
          maintTarget?.status === 'UnderMaintenance'
            ? `Complete Maintenance • ${maintTarget.brand} ${maintTarget.model}`
            : `Schedule Maintenance • ${maintTarget?.brand} ${maintTarget?.model}`
        }
        subtitle="Calls Maintainable.scheduleMaintenance() or completeMaintenance()."
      >
        <form onSubmit={handleToggleMaintenance} className="space-y-4">
          {maintTarget?.status === 'UnderMaintenance' ? (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Resolution Notes
              </label>
              <input
                value={maintForm.notes}
                onChange={(e) => setMaintForm({ ...maintForm, notes: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Maintenance Description
                </label>
                <input
                  required
                  value={maintForm.description}
                  onChange={(e) =>
                    setMaintForm({ ...maintForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Estimated Cost ($)
                  </label>
                  <input
                    type="number"
                    required
                    value={maintForm.cost}
                    onChange={(e) =>
                      setMaintForm({ ...maintForm, cost: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Technician
                  </label>
                  <input
                    required
                    value={maintForm.technician}
                    onChange={(e) =>
                      setMaintForm({ ...maintForm, technician: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMaintTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium"
            >
              {maintTarget?.status === 'UnderMaintenance'
                ? 'Mark Available'
                : 'Send to Maintenance'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Composed MaintenanceLog[] Modal */}
      <Modal
        open={Boolean(logsTarget)}
        onClose={() => setLogsTarget(null)}
        title={`Maintenance Logs • ${logsTarget?.brand} ${logsTarget?.model}`}
        subtitle="Composed MaintenanceLog[] returned via defensive copy from Vehicle."
      >
        {logsTarget && logsTarget.maintenanceLogs.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            No maintenance logs recorded for this vehicle yet.
          </p>
        ) : (
          <div className="space-y-3">
            {logsTarget?.maintenanceLogs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-slate-500">{log.id}</span>
                  <span className="font-semibold text-slate-900">${log.cost.toFixed(2)}</span>
                </div>
                <p className="font-medium text-slate-800">{log.description}</p>
                <p className="text-xs text-slate-500">
                  Technician: {log.technician} • Logged:{' '}
                  {new Date(log.performedAt).toLocaleDateString()}
                  {log.resolvedAt
                    ? ` • Resolved: ${new Date(log.resolvedAt).toLocaleDateString()}`
                    : ' • Active'}
                </p>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};
