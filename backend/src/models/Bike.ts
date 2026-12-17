import { ValidationException } from '../exceptions';
import { VehicleRecord, VehicleType } from './types';
import { Vehicle, VehicleConstructorParams } from './Vehicle';

export interface BikeParams extends VehicleConstructorParams {
  engineCc: number;
  hasGear: boolean;
  bikeType: 'Cruiser' | 'Sport' | 'Commuter';
}

/**
 * Bike subclass with two-wheeler specific attributes and lower insurance/penalty multipliers.
 */
export class Bike extends Vehicle {
  private _engineCc: number;
  private _hasGear: boolean;
  private _bikeType: 'Cruiser' | 'Sport' | 'Commuter';

  constructor(params: BikeParams) {
    super(params);
    this._engineCc = 150;
    this._hasGear = true;
    this._bikeType = 'Commuter';

    this.engineCc = params.engineCc;
    this.hasGear = params.hasGear;
    this.bikeType = params.bikeType;
  }

  public get engineCc(): number {
    return this._engineCc;
  }

  public set engineCc(value: number) {
    if (!Number.isInteger(value) || value < 50 || value > 2500) {
      throw new ValidationException('Bike engine CC must be an integer between 50 and 2500.');
    }
    this._engineCc = value;
  }

  public get hasGear(): boolean {
    return this._hasGear;
  }

  public set hasGear(value: boolean) {
    this._hasGear = Boolean(value);
  }

  public get bikeType(): 'Cruiser' | 'Sport' | 'Commuter' {
    return this._bikeType;
  }

  public set bikeType(value: 'Cruiser' | 'Sport' | 'Commuter') {
    const allowed = ['Cruiser', 'Sport', 'Commuter'];
    if (!allowed.includes(value)) {
      throw new ValidationException(`Bike type must be one of: ${allowed.join(', ')}.`);
    }
    this._bikeType = value;
  }

  public getVehicleType(): VehicleType {
    return 'Bike';
  }

  /**
   * Performance bikes (>=400cc) include safety gear kit surcharge ($6/day vs $3/day).
   */
  public getSubtypeFee(days: number): number {
    this.assertValidDays(days);
    const dailyFee = this._engineCc >= 400 ? 6 : 3;
    return Number((dailyFee * days).toFixed(2));
  }

  public calculateInsuranceFee(days: number): number {
    this.assertValidDays(days);
    const dailyInsurance = this._bikeType === 'Sport' ? 8 : 5;
    return Number((dailyInsurance * days).toFixed(2));
  }

  /**
   * Bikes incur a 1.25x daily rate penalty for every overdue day.
   */
  public calculateLatePenalty(lateDays: number): number {
    if (lateDays < 0) throw new ValidationException('Late days cannot be negative.');
    return Number((lateDays * this.baseDailyRate * 1.25).toFixed(2));
  }

  public getSpecsSummary(): string {
    return `${this._engineCc}cc • ${this._bikeType} • ${this._hasGear ? 'Geared' : 'Gearless'}`;
  }

  public needsService(): boolean {
    return this.mileageKm >= 8000 && this.getMaintenanceLogs().length === 0;
  }

  protected serializeSubtypeFields(): Partial<VehicleRecord> {
    return {
      engineCc: this._engineCc,
      hasGear: this._hasGear,
      bikeType: this._bikeType,
    };
  }
}
