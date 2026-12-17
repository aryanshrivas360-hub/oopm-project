import React from 'react';
import {
  Car,
  Code2,
  LayoutDashboard,
  Receipt,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { UserSummary } from '../types/api';

interface LayoutProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  users: UserSummary[];
  activeActorId: string;
  onChangeActor: (id: string) => void;
  backendHealthy: boolean | null;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'fleet', label: 'Fleet Management', icon: Car },
  { id: 'rentals', label: 'Rentals & Billing', icon: Receipt },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'inspector', label: 'OOP Logic Inspector', icon: Code2 },
];

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onSelectTab,
  users,
  activeActorId,
  onChangeActor,
  backendHealthy,
  children,
}) => {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-slate-900 text-slate-100 flex-shrink-0 flex flex-col justify-between">
        <div>
          <div className="px-6 py-5 border-b border-slate-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow">
              DF
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight leading-none">
                DriveFlow
              </h1>
              <span className="text-[11px] text-slate-400">
                OOP Fleet & Rental System
              </span>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Active Role / Actor Switcher & Health */}
        <div className="p-4 border-t border-slate-800 space-y-3 text-xs">
          <div>
            <label className="flex items-center gap-1.5 text-slate-400 font-semibold uppercase tracking-wider mb-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              Active API Actor (RBAC)
            </label>
            <select
              value={activeActorId}
              onChange={(e) => onChangeActor(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-lg px-2.5 py-1.5 text-xs"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400 mt-1">
              Switch to a Customer to test <code className="text-rose-300">403 UnauthorizedActionException</code> in Fleet.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <span className="text-slate-400">REST API Status</span>
            <span
              className={`inline-flex items-center gap-1.5 font-medium ${
                backendHealthy === true
                  ? 'text-emerald-400'
                  : backendHealthy === false
                  ? 'text-rose-400'
                  : 'text-slate-400'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  backendHealthy === true
                    ? 'bg-emerald-400'
                    : backendHealthy === false
                    ? 'bg-rose-400'
                    : 'bg-slate-400'
                }`}
              />
              {backendHealthy === true
                ? 'Connected'
                : backendHealthy === false
                ? 'Offline'
                : 'Checking'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
};
