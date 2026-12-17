import React from 'react';

const STYLES: Record<string, string> = {
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rented: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200',
  Returned: 'bg-slate-100 text-slate-700 border-slate-200',
  UnderMaintenance: 'bg-amber-50 text-amber-700 border-amber-200',
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Car: 'bg-sky-50 text-sky-700 border-sky-200',
  Bike: 'bg-violet-50 text-violet-700 border-violet-200',
  Truck: 'bg-orange-50 text-orange-700 border-orange-200',
  RegularCustomer: 'bg-slate-100 text-slate-700 border-slate-200',
  CorporateCustomer: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  FleetManager: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const LABELS: Record<string, string> = {
  UnderMaintenance: 'Maintenance',
  RegularCustomer: 'Regular',
  CorporateCustomer: 'Corporate',
  FleetManager: 'Fleet Manager',
};

export const StatusBadge: React.FC<{ value: string; className?: string }> = ({
  value,
  className = '',
}) => {
  const style = STYLES[value] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  const label = LABELS[value] ?? value;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style} ${className}`}
    >
      {label}
    </span>
  );
};
