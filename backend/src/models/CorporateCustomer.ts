import { ValidationException } from '../exceptions';
import { Customer, CustomerConstructorParams } from './Customer';
import { UserRecord, UserRole } from './types';

export interface CorporateCustomerParams extends CustomerConstructorParams {
  companyName: string;
  gstNumber: string;
  creditLimit?: number;
}

/**
 * Level 3 Concrete Class: Business/Enterprise account.
 * Receives automatic 10% partner tier discount and extended 90-day rental allowance.
 */
export class CorporateCustomer extends Customer {
  private _companyName: string;
  private _gstNumber: string;
  private _creditLimit: number;

  constructor(params: CorporateCustomerParams) {
    super(params);
    this._companyName = '';
    this._gstNumber = '';
    this._creditLimit = 10000;

    this.companyName = params.companyName;
    this.gstNumber = params.gstNumber;
    this.creditLimit = params.creditLimit ?? 10000;
  }

  public get companyName(): string {
    return this._companyName;
  }

  public set companyName(value: string) {
    if (!value || value.trim().length < 2) {
      throw new ValidationException('Company name must be at least 2 characters.');
    }
    this._companyName = value.trim();
  }

  public get gstNumber(): string {
    return this._gstNumber;
  }

  public set gstNumber(value: string) {
    if (!value || value.trim().length < 6) {
      throw new ValidationException('Corporate tax/GST number must be at least 6 characters.');
    }
    this._gstNumber = value.trim().toUpperCase();
  }

  public get creditLimit(): number {
    return this._creditLimit;
  }

  public set creditLimit(value: number) {
    if (typeof value !== 'number' || Number.isNaN(value) || value < 500) {
      throw new ValidationException('Corporate credit limit must be at least $500.');
    }
    this._creditLimit = Number(value.toFixed(2));
  }

  public getRole(): UserRole {
    return 'CorporateCustomer';
  }

  public getDiscountRate(): number {
    return 0.1;
  }

  public getMaxAllowedDays(): number {
    return 90;
  }

  public getCustomerTier(): string {
    return `Corporate Partner (${this._companyName} - 10% off)`;
  }

  public toJSON(): UserRecord {
    return {
      ...this.baseCustomerRecord(),
      role: this.getRole(),
      companyName: this._companyName,
      gstNumber: this._gstNumber,
      creditLimit: this._creditLimit,
    };
  }
}
