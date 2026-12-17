import crypto from 'crypto';
import { UnauthorizedActionException, ValidationException } from '../exceptions';
import { DomainAction, Identifiable, UserRecord, UserRole } from './types';

export interface UserConstructorParams {
  id?: string;
  name: string;
  email: string;
  phone: string;
  createdAt?: string;
}

/**
 * Level 1 Abstract Base Class for all actors in DriveFlow.
 * Demonstrates Encapsulation (private fields + validated setters) and
 * Runtime Polymorphism via abstract role/permission methods.
 */
export abstract class User implements Identifiable {
  private readonly _id: string;
  private _name: string;
  private _email: string;
  private _phone: string;
  private readonly _createdAt: string;

  protected constructor(params: UserConstructorParams) {
    this._id = params.id ?? `USR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    this._name = '';
    this._email = '';
    this._phone = '';
    this._createdAt = params.createdAt ?? new Date().toISOString();

    this.name = params.name;
    this.email = params.email;
    this.phone = params.phone;
  }

  public get id(): string {
    return this._id;
  }

  public get name(): string {
    return this._name;
  }

  public set name(value: string) {
    if (!value || value.trim().length < 2) {
      throw new ValidationException('User name must be at least 2 characters.');
    }
    this._name = value.trim();
  }

  public get email(): string {
    return this._email;
  }

  public set email(value: string) {
    if (!value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
      throw new ValidationException('Please provide a valid email address.');
    }
    this._email = value.trim().toLowerCase();
  }

  public get phone(): string {
    return this._phone;
  }

  public set phone(value: string) {
    if (!value || value.trim().length < 7) {
      throw new ValidationException('Phone number must be at least 7 characters.');
    }
    this._phone = value.trim();
  }

  public get createdAt(): string {
    return this._createdAt;
  }

  // --- Polymorphic Permissions & Identity ---

  public abstract getRole(): UserRole;
  public abstract canPerformAction(action: DomainAction): boolean;
  public abstract toJSON(): UserRecord;

  public assertCanPerform(action: DomainAction): void {
    if (!this.canPerformAction(action)) {
      throw new UnauthorizedActionException(
        `Role '${this.getRole()}' (${this._name}) is not authorized to perform '${action}'.`,
        { userId: this._id, role: this.getRole(), action }
      );
    }
  }
}
