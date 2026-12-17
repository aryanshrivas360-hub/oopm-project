import { ValidationException } from '../exceptions';
import { Customer, CustomerConstructorParams } from './Customer';
import { UserRecord, UserRole } from './types';

export interface RegularCustomerParams extends CustomerConstructorParams {
  loyaltyPoints?: number;
}

/**
 * Level 3 Concrete Class: Standard individual customer.
 * Earns loyalty points per rental; gets 5% tier discount once >= 100 points.
 */
export class RegularCustomer extends Customer {
  private _loyaltyPoints: number;

  constructor(params: RegularCustomerParams) {
    super(params);
    this._loyaltyPoints = 0;
    this.loyaltyPoints = params.loyaltyPoints ?? 0;
  }

  public get loyaltyPoints(): number {
    return this._loyaltyPoints;
  }

  public set loyaltyPoints(value: number) {
    if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
      throw new ValidationException('Loyalty points cannot be negative.');
    }
    this._loyaltyPoints = Math.floor(value);
  }

  public addLoyaltyPoints(points: number): void {
    if (points > 0) {
      this._loyaltyPoints += Math.floor(points);
    }
  }

  public getRole(): UserRole {
    return 'RegularCustomer';
  }

  public getDiscountRate(): number {
    return this._loyaltyPoints >= 100 ? 0.05 : 0;
  }

  public getMaxAllowedDays(): number {
    return 14;
  }

  public getCustomerTier(): string {
    return this._loyaltyPoints >= 100 ? 'Regular (Loyalty Silver - 5% off)' : 'Regular (Standard)';
  }

  public toJSON(): UserRecord {
    return {
      ...this.baseCustomerRecord(),
      role: this.getRole(),
      loyaltyPoints: this._loyaltyPoints,
    };
  }
}
