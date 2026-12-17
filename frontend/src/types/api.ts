export type VehicleType = 'Car' | 'Bike' | 'Truck';
export type VehicleStatus = 'Available' | 'Rented' | 'UnderMaintenance';
export type BookingStatus = 'Rented' | 'Overdue' | 'Returned';
export type UserRole = 'RegularCustomer' | 'CorporateCustomer' | 'FleetManager';
export type PricingStrategyType =
  | 'StandardPricing'
  | 'WeekendSurgePricing'
  | 'CorporateDiscountPricing';
export type PaymentMethod = 'Card' | 'CorporateCredit' | 'UPI' | 'Cash';

export interface MaintenanceLog {
  id: string;
  description: string;
  cost: number;
  performedAt: string;
  resolvedAt: string | null;
  technician: string;
}

export interface Vehicle {
  id: string;
  type: VehicleType;
  brand: string;
  model: string;
  year: number;
  licensePlate: string;
  baseDailyRate: number;
  status: VehicleStatus;
  mileageKm: number;
  maintenanceLogs: MaintenanceLog[];
  specsSummary: string;
  needsService: boolean;
  // Car
  seats?: number;
  transmission?: 'Automatic' | 'Manual';
  fuelType?: 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid';
  // Bike
  engineCc?: number;
  hasGear?: boolean;
  bikeType?: 'Cruiser' | 'Sport' | 'Commuter';
  // Truck
  payloadTons?: number;
  axles?: number;
  hasRefrigeration?: boolean;
}

export interface Customer {
  id: string;
  role: 'RegularCustomer' | 'CorporateCustomer';
  name: string;
  email: string;
  phone: string;
  createdAt: string;
  licenseNumber: string;
  address: string;
  loyaltyPoints?: number;
  companyName?: string;
  gstNumber?: string;
  creditLimit?: number;
  tierLabel: string;
  discountRate: number;
  maxAllowedDays: number;
  totalBookings: number;
  activeBookings: number;
  totalSpent: number;
}

export interface UserSummary {
  id: string;
  name: string;
  role: UserRole;
  email?: string;
}

export interface InvoiceLineItem {
  id: string;
  label: string;
  category:
    | 'BaseRate'
    | 'SubtypeFee'
    | 'Insurance'
    | 'StrategyAdjustment'
    | 'CustomerDiscount'
    | 'PromoDiscount'
    | 'LatePenalty'
    | 'Tax';
  amount: number;
}

export interface Payment {
  id: string;
  amount: number;
  method: PaymentMethod;
  status: 'Pending' | 'Paid';
  transactionRef: string;
  paidAt: string | null;
}

export interface Booking {
  id: string;
  customerId: string;
  vehicleId: string;
  status: BookingStatus;
  strategyType: PricingStrategyType;
  days: number;
  lateDays: number;
  includeInsurance: boolean;
  discountCode: string | null;
  startDate: string;
  dueDate: string;
  returnedAt: string | null;
  lineItems: InvoiceLineItem[];
  payment: Payment;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  // Enriched fields
  customerName: string;
  customerRole: string;
  customerTier: string;
  vehicleLabel: string;
  vehiclePlate: string;
  vehicleType: VehicleType;
}

export interface DashboardSummary {
  totalVehicles: number;
  availableVehicles: number;
  rentedVehicles: number;
  maintenanceVehicles: number;
  activeRentals: number;
  overdueRentals: number;
  returnedRentals: number;
  totalRevenue: number;
  collectedRevenue: number;
  pendingRevenue: number;
  totalPenalties: number;
  fleetByType: Array<{
    type: VehicleType;
    total: number;
    available: number;
    rented: number;
    maintenance: number;
  }>;
  recentBookings: Booking[];
}

export interface BackendErrorPayload {
  type: string;
  code: string;
  statusCode: number;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PolymorphismInspectResponse {
  concept: string;
  explanation: string;
  days: number;
  lateDays: number;
  results: Array<{
    id: string;
    concreteClass: string;
    vehicleType: VehicleType;
    label: string;
    licensePlate: string;
    specsSummary: string;
    baseDailyRate: number;
    days: number;
    lateDays: number;
    polymorphicOutputs: {
      calculateRentalRate: number;
      getSubtypeFee: number;
      calculateInsuranceFee: number;
      calculateLatePenalty: number;
      totalWithInsurance: number;
      needsService: boolean;
    };
  }>;
}

export interface OverloadingInspectResponse {
  concept: string;
  vehicle: {
    id: string;
    className: string;
    label: string;
  };
  overloadOneCall: string;
  overloadOneResult: number;
  overloadTwoCall: string;
  overloadTwoResult: {
    days: number;
    baseRate: number;
    subtypeFee: number;
    insuranceFee: number;
    discountCode: string | null;
    discountAmount: number;
    taxAmount: number;
    totalCost: number;
  };
}

export interface InspectorContextResponse {
  strategies: Array<{
    type: PricingStrategyType;
    displayName: string;
    description: string;
  }>;
  vehicles: Array<{
    id: string;
    label: string;
    status: VehicleStatus;
    type: VehicleType;
  }>;
  bookings: Array<{
    id: string;
    status: BookingStatus;
    strategyType: PricingStrategyType;
    totalAmount: number;
    vehicleId: string;
    customerId: string;
  }>;
  users: UserSummary[];
}
