import crypto from 'crypto';
import { ValidationException } from '../exceptions';
import { MaintenanceLogData } from './types';

/**
 * Composed entity owned by a Vehicle.
 * Tracks individual service/repair records with strict validation.
 */
export class MaintenanceLog {
  private readonly _id: string;
  private _description: string;
  private _cost: number;
  private readonly _performedAt: string;
  private _resolvedAt: string | null;
  private _technician: string;

  constructor(params: {
    id?: string;
    description: string;
    cost: number;
    performedAt?: string;
    resolvedAt?: string | null;
    technician: string;
  }) {
    if (!params.description || params.description.trim().length < 3) {
      throw new ValidationException('Maintenance description must be at least 3 characters.');
    }
    if (typeof params.cost !== 'number' || Number.isNaN(params.cost) || params.cost < 0) {
      throw new ValidationException('Maintenance cost must be a non-negative number.');
    }
    if (!params.technician || params.technician.trim().length < 2) {
      throw new ValidationException('Technician name must be at least 2 characters.');
    }

    this._id = params.id ?? `MNT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    this._description = params.description.trim();
    this._cost = Number(params.cost.toFixed(2));
    this._performedAt = params.performedAt ?? new Date().toISOString();
    this._resolvedAt = params.resolvedAt ?? null;
    this._technician = params.technician.trim();
  }

  public get id(): string {
    return this._id;
  }

  public get description(): string {
    return this._description;
  }

  public get cost(): number {
    return this._cost;
  }

  public get performedAt(): string {
    return this._performedAt;
  }

  public get resolvedAt(): string | null {
    return this._resolvedAt;
  }

  public get technician(): string {
    return this._technician;
  }

  public markResolved(notes?: string): void {
    if (!this._resolvedAt) {
      this._resolvedAt = new Date().toISOString();
    }
    if (notes && notes.trim().length > 0) {
      this._description = `${this._description} [Resolved: ${notes.trim()}]`;
    }
  }

  public toJSON(): MaintenanceLogData {
    return {
      id: this._id,
      description: this._description,
      cost: this._cost,
      performedAt: this._performedAt,
      resolvedAt: this._resolvedAt,
      technician: this._technician,
    };
  }
}
