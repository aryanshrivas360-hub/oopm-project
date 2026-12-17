import { ValidationException } from '../exceptions';
import { DomainAction, UserRecord } from './types';
import { User, UserConstructorParams } from './User';

export interface CustomerConstructorParams extends UserConstructorParams {
  licenseNumber: string;
  address: string;
}

/**
 * Level 2 Abstract Class extending User for rental customers.
 * Adds driving license & address validation plus polymorphic tier discounts/limits.
 */
export abstract class Customer extends User {
  private _licenseNumber: string;
  private _address: string;

  protected constructor(params: CustomerConstructorParams) {
    super(params);
    this._licenseNumber = '';
    this._address = '';

    this.licenseNumber = params.licenseNumber;
    this.address = params.address;
  }

  public get licenseNumber(): string {
    return this._licenseNumber;
  }

  public set licenseNumber(value: string) {
    if (!value || value.trim().length < 5) {
      throw new ValidationException('Driving license number must be at least 5 characters.');
    }
    this._licenseNumber = value.trim().toUpperCase();
  }

  public get address(): string {
    return this._address;
  }

  public set address(value: string) {
    if (!value || value.trim().length < 5) {
      throw new ValidationException('Customer address must be at least 5 characters.');
    }
    this._address = value.trim();
  }

  public abstract getDiscountRate(): number;
  public abstract getMaxAllowedDays(): number;
  public abstract getCustomerTier(): string;

  /**
   * Customers can view fleet and create bookings, but cannot edit/delete fleet
   * or toggle maintenance mode (reserved for FleetManager).
   */
  public canPerformAction(action: DomainAction): boolean {
    return action === 'VIEW_FLEET' || action === 'CREATE_BOOKING';
  }

  protected baseCustomerRecord(): Omit<UserRecord, 'role'> {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      phone: this.phone,
      createdAt: this.createdAt,
      licenseNumber: this._licenseNumber,
      address: this._address,
    };
  }
}
