import { DomainAction, UserRecord, UserRole } from './types';
import { Staff, StaffConstructorParams } from './Staff';

/**
 * Level 3 Concrete Class: FleetManager with full administrative & fleet permissions.
 */
export class FleetManager extends Staff {
  constructor(params: StaffConstructorParams) {
    super(params);
  }

  public getRole(): UserRole {
    return 'FleetManager';
  }

  public canPerformAction(_action: DomainAction): boolean {
    // Fleet managers are authorized for all fleet, maintenance, and booking operations
    return true;
  }

  public toJSON(): UserRecord {
    return {
      id: this.id,
      role: this.getRole(),
      name: this.name,
      email: this.email,
      phone: this.phone,
      createdAt: this.createdAt,
      employeeCode: this.employeeCode,
      department: this.department,
    };
  }
}
