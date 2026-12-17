import { ValidationException } from '../exceptions';
import { User, UserConstructorParams } from './User';

export interface StaffConstructorParams extends UserConstructorParams {
  employeeCode: string;
  department: string;
}

/**
 * Level 2 Abstract Class extending User for internal operations staff.
 */
export abstract class Staff extends User {
  private _employeeCode: string;
  private _department: string;

  protected constructor(params: StaffConstructorParams) {
    super(params);
    this._employeeCode = '';
    this._department = '';

    this.employeeCode = params.employeeCode;
    this.department = params.department;
  }

  public get employeeCode(): string {
    return this._employeeCode;
  }

  public set employeeCode(value: string) {
    if (!value || value.trim().length < 3) {
      throw new ValidationException('Employee code must be at least 3 characters.');
    }
    this._employeeCode = value.trim().toUpperCase();
  }

  public get department(): string {
    return this._department;
  }

  public set department(value: string) {
    if (!value || value.trim().length < 2) {
      throw new ValidationException('Department name must be at least 2 characters.');
    }
    this._department = value.trim();
  }
}
