import { ValidationException } from '../exceptions';
import { VehicleRecord, VehicleType } from './types';
import { Vehicle, VehicleConstructorParams } from './Vehicle';

export interface CarParams extends VehicleConstructorParams {
  seats: number;
  transmission: 'Automatic' | 'Manual';
  fuelType: 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid';
}

/**
 * Car subclass demonstrating inheritance and runtime polymorphism.
 */
export class Car extends Vehicle {
  private _seats: number;
  private _transmission: 'Automatic' | 'Manual';
  private _fuelType: 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid';

  constructor(params: CarParams) {
    super(params);
    this._seats = 4;
    this._transmission = 'Automatic';
    this._fuelType = 'Petrol';

    this.seats = params.seats;
    this.transmission = params.transmission;
    this.fuelType = params.fuelType;
  }

  public get seats(): number {
    return this._seats;
  }

  public set seats(value: number) {
    if (!Number.isInteger(value) || value < 2 || value > 9) {
      throw new ValidationException('Car seats must be an integer between 2 and 9.');
    }
    this._seats = value;
  }

  public get transmission(): 'Automatic' | 'Manual' {
    return this._transmission;
  }

  public set transmission(value: 'Automatic' | 'Manual') {
    if (value !== 'Automatic' && value !== 'Manual') {
      throw new ValidationException("Car transmission must be 'Automatic' or 'Manual'.");
    }
    this._transmission = value;
  }

  public get fuelType(): 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid' {
    return this._fuelType;
  }

  public set fuelType(value: 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid') {
    const allowed = ['Petrol', 'Diesel', 'Electric', 'Hybrid'];
    if (!allowed.includes(value)) {
      throw new ValidationException(`Car fuelType must be one of: ${allowed.join(', ')}.`);
    }
    this._fuelType = value;
  }

  public getVehicleType(): VehicleType {
    return 'Car';
  }

  /**
   * Larger SUVs/MPVs (>5 seats) carry a higher cabin upkeep fee ($12/day vs $6/day).
   */
  public getSubtypeFee(days: number): number {
    this.assertValidDays(days);
    const dailyFee = this._seats > 5 ? 12 : 6;
    return Number((dailyFee * days).toFixed(2));
  }

  public calculateInsuranceFee(days: number): number {
    this.assertValidDays(days);
    const dailyInsurance = this._fuelType === 'Electric' ? 15 : 12;
    return Number((dailyInsurance * days).toFixed(2));
  }

  /**
   * Cars incur a 1.5x daily rate penalty for every overdue day.
   */
  public calculateLatePenalty(lateDays: number): number {
    if (lateDays < 0) throw new ValidationException('Late days cannot be negative.');
    return Number((lateDays * this.baseDailyRate * 1.5).toFixed(2));
  }

  public getSpecsSummary(): string {
    return `${this._seats} Seats • ${this._transmission} • ${this._fuelType}`;
  }

  public needsService(): boolean {
    return this.mileageKm >= 15000 && this.getMaintenanceLogs().length === 0;
  }

  protected serializeSubtypeFields(): Partial<VehicleRecord> {
    return {
      seats: this._seats,
      transmission: this._transmission,
      fuelType: this._fuelType,
    };
  }
}
