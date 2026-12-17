export type VehicleType = 'Car' | 'Bike' | 'Truck';

export type VehicleStatus = 'Available' | 'Rented' | 'UnderMaintenance';

export type BookingStatus = 'Rented' | 'Overdue' | 'Returned';

export type UserRole = 'RegularCustomer' | 'CorporateCustomer' | 'FleetManager';

export type PricingStrategyType =
  | 'StandardPricing'
  | 'WeekendSurgePricing'
  | 'CorporateDiscountPricing';

export type PaymentStatus = 'Pending' | 'Paid';

export type DomainAction =
  | 'ADD_VEHICLE'
  | 'EDIT_VEHICLE'
  | 'DELETE_VEHICLE'
  | 'TOGGLE_MAINTENANCE'
  | 'CREATE_BOOKING'
  | 'PROCESS_RETURN'
  | 'MARK_OVERDUE'
  | 'VIEW_FLEET';

export interface Identifiable {
  id: string;
}

export interface MaintenanceLogData {
  id: string;
  description: string;
  cost: number;
  performedAt: string;
  resolvedAt: string | null;
  technician: string;
}

export interface InvoiceLineItemData {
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

export interface PaymentData {
  id: string;
  amount: number;
  method: 'Card' | 'CorporateCredit' | 'UPI' | 'Cash';
  status: PaymentStatus;
  transactionRef: string;
  paidAt: string | null;
}

export interface RentalCostPreview {
  days: number;
  baseRate: number;
  subtypeFee: number;
  insuranceFee: number;
  discountCode: string | null;
  discountAmount: number;
  taxAmount: number;
  totalCost: number;
}

export interface VehicleRecord {
  id: string;
  type: VehicleType;
  brand: string;
  model: string;
  year: number;
  licensePlate: string;
  baseDailyRate: number;
  status: VehicleStatus;
  mileageKm: number;
  maintenanceLogs: MaintenanceLogData[];
  // Car fields
  seats?: number;
  transmission?: 'Automatic' | 'Manual';
  fuelType?: 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid';
  // Bike fields
  engineCc?: number;
  hasGear?: boolean;
  bikeType?: 'Cruiser' | 'Sport' | 'Commuter';
  // Truck fields
  payloadTons?: number;
  axles?: number;
  hasRefrigeration?: boolean;
}

export interface UserRecord {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
  // Customer fields
  licenseNumber?: string;
  address?: string;
  // RegularCustomer
  loyaltyPoints?: number;
  // CorporateCustomer
  companyName?: string;
  gstNumber?: string;
  creditLimit?: number;
  // FleetManager / Staff
  employeeCode?: string;
  department?: string;
}

export interface BookingRecord {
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
  lineItems: InvoiceLineItemData[];
  payment: PaymentData;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
}

export interface DatabaseSchema {
  vehicles: VehicleRecord[];
  users: UserRecord[];
  bookings: BookingRecord[];
}
