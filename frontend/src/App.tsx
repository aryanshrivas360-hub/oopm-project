import React, { useEffect, useState } from 'react';
import { api } from './api/client';
import { Layout } from './components/Layout';
import { CustomersPage } from './pages/CustomersPage';
import { DashboardPage } from './pages/DashboardPage';
import { FleetPage } from './pages/FleetPage';
import { InspectorPage } from './pages/InspectorPage';
import { RentalsPage } from './pages/RentalsPage';
import { UserSummary } from './types/api';

export function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [activeActorId, setActiveActorId] = useState('');
  const [backendHealthy, setBackendHealthy] = useState<boolean | null>(null);

  useEffect(() => {
    api
      .health()
      .then(() => setBackendHealthy(true))
      .catch(() => setBackendHealthy(false));

    api
      .listAllUsers()
      .then((list) => {
        setUsers(list);
        const manager = list.find((u) => u.role === 'FleetManager') ?? list[0];
        if (manager) setActiveActorId(manager.id);
      })
      .catch(() => {});
  }, []);

  return (
    <Layout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      users={users}
      activeActorId={activeActorId}
      onChangeActor={setActiveActorId}
      backendHealthy={backendHealthy}
    >
      {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
      {activeTab === 'fleet' && <FleetPage activeActorId={activeActorId} />}
      {activeTab === 'rentals' && <RentalsPage />}
      {activeTab === 'customers' && <CustomersPage />}
      {activeTab === 'inspector' && <InspectorPage />}
    </Layout>
  );
}

export default App;
