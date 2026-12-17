import {
  BackendErrorPayload,
  Booking,
  Customer,
  DashboardSummary,
  InspectorContextResponse,
  OverloadingInspectResponse,
  PaymentMethod,
  PolymorphismInspectResponse,
  PricingStrategyType,
  UserSummary,
  Vehicle,
  VehicleStatus,
} from '../types/api';

const API_BASE = '/api';

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly payload: BackendErrorPayload;

  constructor(payload: BackendErrorPayload) {
    super(payload.message);
    this.name = payload.type;
    this.statusCode = payload.statusCode;
    this.payload = payload;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  actorId?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (actorId) {
    headers['x-actor-id'] = actorId;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const json = await res.json();

  if (!res.ok || !json.success) {
    const errorPayload: BackendErrorPayload = json.error ?? {
      type: 'HttpError',
      code: 'HTTP_ERROR',
      statusCode: res.status,
      message: `Request failed with status ${res.status}`,
      details: null,
    };
    throw new ApiClientError(errorPayload);
  }

  return json.data as T;
}

export const api = {
  health: () =>
    request<{ service: string; status: string; persistence: string; timestamp: string }>(
      '/health'
    ),

  // Dashboard
  getDashboardSummary: () => request<DashboardSummary>('/bookings/dashboard/summary'),

  // Vehicles
  listVehicles: (params?: { type?: string; status?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.type && params.type !== 'All') qs.set('type', params.type);
    if (params?.status && params.status !== 'All') qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const query = qs.toString();
    return request<Vehicle[]>(`/vehicles${query ? `?${query}` : ''}`);
  },
  createVehicle: (body: Record<string, unknown>, actorId?: string) =>
    request<Vehicle>('/vehicles', { method: 'POST', body: JSON.stringify(body) }, actorId),
  updateVehicle: (id: string, body: Record<string, unknown>, actorId?: string) =>
    request<Vehicle>(
      `/vehicles/${id}`,
      { method: 'PUT', body: JSON.stringify(body) },
      actorId
    ),
  deleteVehicle: (id: string, actorId?: string) =>
    request<{ deletedId: string }>(
      `/vehicles/${id}`,
      { method: 'DELETE' },
      actorId
    ),
  toggleMaintenance: (
    id: string,
    body: { description?: string; cost?: number; technician?: string; notes?: string },
    actorId?: string
  ) =>
    request<Vehicle>(
      `/vehicles/${id}/maintenance`,
      { method: 'POST', body: JSON.stringify(body) },
      actorId
    ),
  transitionVehicleStatus: (id: string, status: VehicleStatus, actorId?: string) =>
    request<Vehicle>(
      `/vehicles/${id}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      actorId
    ),

  // Customers & Users
  listCustomers: () => request<Customer[]>('/customers'),
  listAllUsers: () => request<UserSummary[]>('/customers/users/all'),
  getCustomerDetails: (id: string) =>
    request<{ customer: Customer; bookings: Booking[] }>(`/customers/${id}`),
  createCustomer: (body: Record<string, unknown>) =>
    request<Customer>('/customers', { method: 'POST', body: JSON.stringify(body) }),
  deleteCustomer: (id: string) =>
    request<{ deletedId: string }>(`/customers/${id}`, { method: 'DELETE' }),

  // Bookings & Billing
  listBookings: (status?: string) => {
    const qs = status && status !== 'All' ? `?status=${encodeURIComponent(status)}` : '';
    return request<Booking[]>(`/bookings${qs}`);
  },
  getBooking: (id: string) => request<Booking>(`/bookings/${id}`),
  createBooking: (body: {
    customerId: string;
    vehicleId: string;
    strategyType: PricingStrategyType;
    days: number;
    includeInsurance: boolean;
    discountCode?: string | null;
    paymentMethod?: PaymentMethod;
  }) => request<Booking>('/bookings', { method: 'POST', body: JSON.stringify(body) }),
  switchBookingStrategy: (id: string, strategyType: PricingStrategyType) =>
    request<Booking>(`/bookings/${id}/strategy`, {
      method: 'PATCH',
      body: JSON.stringify({ strategyType }),
    }),
  markBookingOverdue: (id: string, lateDays: number) =>
    request<Booking>(`/bookings/${id}/overdue`, {
      method: 'POST',
      body: JSON.stringify({ lateDays }),
    }),
  processBookingReturn: (
    id: string,
    body: {
      lateDays?: number;
      addedKm?: number;
      paymentMethod?: PaymentMethod;
      settlePayment?: boolean;
    }
  ) =>
    request<Booking>(`/bookings/${id}/return`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  settleBookingPayment: (id: string, method?: PaymentMethod) =>
    request<Booking>(`/bookings/${id}/pay`, {
      method: 'POST',
      body: JSON.stringify({ method }),
    }),
  deleteBooking: (id: string) =>
    request<{ deletedId: string }>(`/bookings/${id}`, { method: 'DELETE' }),

  // OOP Logic Inspector
  getInspectorContext: () => request<InspectorContextResponse>('/inspector/context'),
  inspectPolymorphism: (days: number, lateDays: number) =>
    request<PolymorphismInspectResponse>(
      `/inspector/polymorphism?days=${days}&lateDays=${lateDays}`
    ),
  inspectOverloading: (body: {
    vehicleId?: string;
    days: number;
    discountCode: string;
    includeInsurance: boolean;
  }) =>
    request<OverloadingInspectResponse>('/inspector/overloading', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  triggerExceptionScenario: (scenario: string) =>
    request<null>('/inspector/exception-demo', {
      method: 'POST',
      body: JSON.stringify({ scenario }),
    }),
};
