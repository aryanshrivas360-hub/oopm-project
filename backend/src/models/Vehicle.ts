import crypto from 'crypto';
import {
  InvalidStateException,
  ResourceUnavailableException,
  ValidationException,
} from '../exceptions';
import { Billable, Maintainable } from '../interfaces';
import { MaintenanceLog } from './MaintenanceLog';
import {
  Identifiable,
  InvoiceLineItemData,
  MaintenanceLogData,
  RentalCostPreview,
  VehicleRecord,
  VehicleStatus,
  VehicleType,
} from './types';

export interface VehicleConstructorParams {
  id?: string;
  brand: string;
  model: string;
  year: number;
  licensePlate: string;
  baseDailyRate: number;
  status?: VehicleStatus;
  mileageKm?: number;
  maintenanceLogs?: MaintenanceLogData[];
}

const PROMO_CODES: Record<string, number> = {
  DRIVE10: 0.1,
  STUDENT15: 0.15,
  VIP20: 0.2,
};

/**
 * Abstract base class representing a rentable fleet vehicle.
 * Demonstrates:
 *  - Encapsulation: private fields with validated setters and defensive copies.
 *  - Abstraction: implements Billable & Maintainable contracts, plus abstract hooks.
 *  - Composition: owns MaintenanceLog[] lifecycle.
 *  - Compile-time polymorphism: overloaded calculateRentalCost() signatures.
 */
export abstract class Vehicle implements Billable, Maintainable, Identifiable {
  private readonly _id: string;
  private _brand: string;
  private _model: string;
  private _year: number;
  private _licensePlate: string;
  private _baseDailyRate: number;
  private _status: VehicleStatus;
  private _mileageKm: number;
  // Composition: MaintenanceLog instances belong strictly to this Vehicle
  private _maintenanceLogs: MaintenanceLog[];

  protected constructor(params: VehicleConstructorParams) {
    this._id = params.id ?? `VEH-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    this._brand = '';
    this._model = '';
    this._year = 2020;
    this._licensePlate = '';
    this._baseDailyRate = 1;
    this._status = params.status ?? 'Available';
    this._mileageKm = 0;

    // Validate through setters
    this.brand = params.brand;
    this.model = params.model;
    this.year = params.year;
    this.licensePlate = params.licensePlate;
    this.baseDailyRate = params.baseDailyRate;
    this.mileageKm = params.mileageKm ?? 0;

    this._maintenanceLogs = (params.maintenanceLogs ?? []).map(
      (log) => new MaintenanceLog(log)
    );
  }

  // --- Encapsulated Getters & Validated Setters ---

  public get id(): string {
    return this._id;
  }

  public get brand(): string {
    return this._brand;
  }

  public set brand(value: string) {
    if (!value || value.trim().length < 2) {
      throw new ValidationException('Vehicle brand must be at least 2 characters.');
    }
    this._brand = value.trim();
  }

  public get model(): string {
    return this._model;
  }

  public set model(value: string) {
    if (!value || value.trim().length < 1) {
      throw new ValidationException('Vehicle model cannot be empty.');
    }
    this._model = value.trim();
  }

  public get year(): number {
    return this._year;
  }

  public set year(value: number) {
    const currentYear = new Date().getFullYear() + 1;
    if (!Number.isInteger(value) || value < 1990 || value > currentYear) {
      throw new ValidationException(
        `Vehicle year must be an integer between 1990 and ${currentYear}.`
      );
    }
    this._year = value;
  }

  public get licensePlate(): string {
    return this._licensePlate;
  }

  public set licensePlate(value: string) {
    if (!value || value.trim().length < 4) {
      throw new ValidationException('License plate must be at least 4 characters.');
    }
    this._licensePlate = value.trim().toUpperCase();
  }

  public get baseDailyRate(): number {
    return this._baseDailyRate;
  }

  public set baseDailyRate(value: number) {
    if (typeof value !== 'number' || Number.isNaN(value) || value <= 0) {
      throw new ValidationException('Base daily rate must be greater than 0.');
    }
    this._baseDailyRate = Number(value.toFixed(2));
  }

  public get status(): VehicleStatus {
    return this._status;
  }

  public get mileageKm(): number {
    return this._mileageKm;
  }

  public set mileageKm(value: number) {
    if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
      throw new ValidationException('Mileage must be a non-negative number.');
    }
    this._mileageKm = Math.round(value);
  }

  // --- Abstract methods (Runtime Polymorphism hooks) ---

  public abstract getVehicleType(): VehicleType;
  public abstract getSubtypeFee(days: number): number;
  public abstract calculateInsuranceFee(days: number): number;
  public abstract calculateLatePenalty(lateDays: number): number;
  public abstract getSpecsSummary(): string;
  public abstract needsService(): boolean;
  protected abstract serializeSubtypeFields(): Partial<VehicleRecord>;

  // --- Billable implementation ---

  public calculateRentalRate(days: number): number {
    this.assertValidDays(days);
    return Number((this._baseDailyRate * days).toFixed(2));
  }

  public generateLineItems(
    days: number,
    includeInsurance: boolean,
    lateDays: number = 0
  ): InvoiceLineItemData[] {
    this.assertValidDays(days);
    const items: InvoiceLineItemData[] = [
      {
        id: `LI-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
        label: `Base Rental (${this.getVehicleType()}: ${this._brand} ${this._model} x ${days} day${days > 1 ? 's' : ''})`,
        category: 'BaseRate',
        amount: this.calculateRentalRate(days),
      },
    ];

    const subtypeFee = this.getSubtypeFee(days);
    if (subtypeFee > 0) {
      items.push({
        id: `LI-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
        label: `${this.getVehicleType()} Subtype Service Fee`,
        category: 'SubtypeFee',
        amount: subtypeFee,
      });
    }

    if (includeInsurance) {
      items.push({
        id: `LI-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
        label: `${this.getVehicleType()} Protection Insurance (${days}d)`,
        category: 'Insurance',
        amount: this.calculateInsuranceFee(days),
      });
    }

    if (lateDays > 0) {
      items.push({
        id: `LI-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
        label: `Late Return Penalty (${lateDays} overdue day${lateDays > 1 ? 's' : ''})`,
        category: 'LatePenalty',
        amount: this.calculateLatePenalty(lateDays),
      });
    }

    return items;
  }

  /**
   * Compile-time Polymorphism (Method Overloading):
   * Overload 1: Quick cost estimate with just rental days.
   */
  public calculateRentalCost(days: number): number;
  /**
   * Overload 2: Detailed cost breakdown with promo discount code & optional insurance.
   */
  public calculateRentalCost(
    days: number,
    discountCode: string,
    includeInsurance: boolean
  ): RentalCostPreview;
  public calculateRentalCost(
    days: number,
    discountCode?: string,
    includeInsurance?: boolean
  ): number | RentalCostPreview {
    this.assertValidDays(days);
    const baseRate = this.calculateRentalRate(days);
    const subtypeFee = this.getSubtypeFee(days);

    // Overload 1 path: only days supplied
    if (discountCode === undefined && includeInsurance === undefined) {
      return Number((baseRate + subtypeFee).toFixed(2));
    }

    // Overload 2 path: full preview with discount code, insurance & 10% tax
    const useInsurance = Boolean(includeInsurance);
    const insuranceFee = useInsurance ? this.calculateInsuranceFee(days) : 0;
    const normalizedCode = discountCode ? discountCode.trim().toUpperCase() : '';
    const promoRate = normalizedCode ? PROMO_CODES[normalizedCode] ?? 0 : 0;
    const discountAmount = Number((baseRate * promoRate).toFixed(2));
    const taxable = Math.max(0, baseRate + subtypeFee + insuranceFee - discountAmount);
    const taxAmount = Number((taxable * 0.1).toFixed(2));
    const totalCost = Number((taxable + taxAmount).toFixed(2));

    return {
      days,
      baseRate,
      subtypeFee,
      insuranceFee,
      discountCode: promoRate > 0 ? normalizedCode : null,
      discountAmount,
      taxAmount,
      totalCost,
    };
  }

  // --- Domain State Machine Transitions ---

  /**
   * Transitions vehicle from Available -> Rented.
   * Rejects if already Rented or UnderMaintenance.
   */
  public markRented(): void {
    if (this._status === 'Rented') {
      throw new ResourceUnavailableException(
        `Vehicle ${this._brand} ${this._model} (${this._licensePlate}) is already rented.`
      );
    }
    if (this._status === 'UnderMaintenance') {
      throw new InvalidStateException(
        'Vehicle',
        this._status,
        'Rented',
        `Vehicle ${this._licensePlate} is currently UnderMaintenance and cannot be rented.`
      );
    }
    this._status = 'Rented';
  }

  /**
   * Transitions vehicle from Rented -> Available and updates odometer.
   */
  public markReturned(addedKm: number = 0): void {
    if (this._status !== 'Rented') {
      throw new InvalidStateException(
        'Vehicle',
        this._status,
        'Available',
        `Cannot return a vehicle that is currently '${this._status}'.`
      );
    }
    if (addedKm < 0 || Number.isNaN(addedKm)) {
      throw new ValidationException('Added mileage cannot be negative.');
    }
    this._mileageKm += Math.round(addedKm);
    this._status = 'Available';
  }

  /**
   * Enforces explicit state transitions for admin/inspector testing.
   */
  public transitionStatus(targetStatus: VehicleStatus): void {
    if (this._status === targetStatus) {
      return;
    }
    if (targetStatus === 'Rented') {
      this.markRented();
      return;
    }
    if (targetStatus === 'UnderMaintenance') {
      if (this._status === 'Rented') {
        throw new InvalidStateException(
          'Vehicle',
          this._status,
          'UnderMaintenance',
          'Cannot send a currently rented vehicle into maintenance until it is returned.'
        );
      }
      this._status = 'UnderMaintenance';
      return;
    }
    if (targetStatus === 'Available') {
      if (this._status === 'Rented') {
        throw new InvalidStateException(
          'Vehicle',
          this._status,
          'Available',
          'Rented vehicles must be returned through a RentalBooking return workflow.'
        );
      }
      this._status = 'Available';
    }
  }

  // --- Maintainable implementation ---

  public scheduleMaintenance(
    description: string,
    estimatedCost: number,
    technician: string
  ): MaintenanceLogData {
    if (this._status === 'Rented') {
      throw new InvalidStateException(
        'Vehicle',
        this._status,
        'UnderMaintenance',
        'Cannot schedule maintenance while the vehicle is actively rented.'
      );
    }
    const log = new MaintenanceLog({
      description,
      cost: estimatedCost,
      technician,
    });
    this._maintenanceLogs.push(log);
    this._status = 'UnderMaintenance';
    return log.toJSON();
  }

  public completeMaintenance(notes?: string): void {
    if (this._status !== 'UnderMaintenance') {
      throw new InvalidStateException(
        'Vehicle',
        this._status,
        'Available',
        `Vehicle is not UnderMaintenance (current state: '${this._status}').`
      );
    }
    const openLog = [...this._maintenanceLogs].reverse().find((log) => !log.resolvedAt);
    if (openLog) {
      openLog.markResolved(notes);
    }
    this._status = 'Available';
  }

  /**
   * Returns a defensive copy so external callers cannot mutate internal logs array.
   */
  public getMaintenanceLogs(): MaintenanceLogData[] {
    return this._maintenanceLogs.map((log) => log.toJSON());
  }

  protected assertValidDays(days: number): void {
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      throw new ValidationException('Rental days must be an integer between 1 and 365.');
    }
  }

  public toJSON(): VehicleRecord {
    return {
      id: this._id,
      type: this.getVehicleType(),
      brand: this._brand,
      model: this._model,
      year: this._year,
      licensePlate: this._licensePlate,
      baseDailyRate: this._baseDailyRate,
      status: this._status,
      mileageKm: this._mileageKm,
      maintenanceLogs: this.getMaintenanceLogs(),
      ...this.serializeSubtypeFields(),
    };
  }
}
