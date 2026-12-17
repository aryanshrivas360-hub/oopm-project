import { ValidationException } from '../exceptions';
import { VehicleRecord, VehicleType } from './types';
import { Vehicle, VehicleConstructorParams } from './Vehicle';

export interface TruckParams extends VehicleConstructorParams {
  payloadTons: number;
  axles: number;
  hasRefrigeration: boolean;
}

/**
 * Heavy commercial Truck subclass with payload/refrigeration-based fees and 2.0x late penalties.
 */
export class Truck extends Vehicle {
  private _payloadTons: number;
  private _axles: number;
  private _hasRefrigeration: boolean;

  constructor(params: TruckParams) {
    super(params);
    this._payloadTons = 2;
    this._axles = 2;
    this._hasRefrigeration = false;

    this.payloadTons = params.payloadTons;
    this.axles = params.axles;
    this.hasRefrigeration = params.hasRefrigeration;
  }

  public get payloadTons(): number {
    return this._payloadTons;
  }

  public set payloadTons(value: number) {
    if (typeof value !== 'number' || Number.isNaN(value) || value < 0.5 || value > 40) {
      throw new ValidationException('Truck payload must be between 0.5 and 40 tons.');
    }
    this._payloadTons = Number(value.toFixed(1));
  }

  public get axles(): number {
    return this._axles;
  }

  public set axles(value: number) {
    if (!Number.isInteger(value) || value < 2 || value > 6) {
      throw new ValidationException('Truck axles must be an integer between 2 and 6.');
    }
    this._axles = value;
  }

  public get hasRefrigeration(): boolean {
    return this._hasRefrigeration;
  }

  public set hasRefrigeration(value: boolean) {
    this._hasRefrigeration = Boolean(value);
  }

  public getVehicleType(): VehicleType {
    return 'Truck';
  }

  /**
   * Commercial freight fee scales by payload tonnage + optional refrigeration unit fee.
   */
  public getSubtypeFee(days: number): number {
    this.assertValidDays(days);
    const freightFee = this._payloadTons * 4;
    const coldChainFee = this._hasRefrigeration ? 15 : 0;
    return Number(((freightFee + coldChainFee) * days).toFixed(2));
  }

  public calculateInsuranceFee(days: number): number {
    this.assertValidDays(days);
    const dailyInsurance = 25 + this._axles * 3;
    return Number((dailyInsurance * days).toFixed(2));
  }

  /**
   * Commercial trucks carry the strictest late penalty: 2.0x base daily rate per late day.
   */
  public calculateLatePenalty(lateDays: number): number {
    if (lateDays < 0) throw new ValidationException('Late days cannot be negative.');
    return Number((lateDays * this.baseDailyRate * 2.0).toFixed(2));
  }

  public getSpecsSummary(): string {
    return `${this._payloadTons}T Payload • ${this._axles} Axles${this._hasRefrigeration ? ' • Reefer' : ''}`;
  }

  public needsService(): boolean {
    return this.mileageKm >= 25000 && this.getMaintenanceLogs().length === 0;
  }

  protected serializeSubtypeFields(): Partial<VehicleRecord> {
    return {
      payloadTons: this._payloadTons,
      axles: this._axles,
      hasRefrigeration: this._hasRefrigeration,
    };
  }
}
