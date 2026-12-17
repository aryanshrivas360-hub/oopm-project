import { ValidationException } from '../exceptions';
import { CorporateCustomer, FleetManager, RegularCustomer, User } from '../models';
import { UserRecord, UserRole } from '../models/types';

export interface CreateUserDTO {
  id?: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  createdAt?: string;
  licenseNumber?: string;
  address?: string;
  loyaltyPoints?: number;
  companyName?: string;
  gstNumber?: string;
  creditLimit?: number;
  employeeCode?: string;
  department?: string;
}

/**
 * Factory helper for creating and rehydrating RegularCustomer, CorporateCustomer, and FleetManager.
 */
export class UserFactory {
  public static createUser(dto: CreateUserDTO): User {
    switch (dto.role) {
      case 'RegularCustomer':
        return new RegularCustomer({
          id: dto.id,
          name: dto.name,
          email: dto.email,
          phone: dto.phone,
          createdAt: dto.createdAt,
          licenseNumber: dto.licenseNumber ?? '',
          address: dto.address ?? '',
          loyaltyPoints: dto.loyaltyPoints !== undefined ? Number(dto.loyaltyPoints) : 0,
        });

      case 'CorporateCustomer':
        return new CorporateCustomer({
          id: dto.id,
          name: dto.name,
          email: dto.email,
          phone: dto.phone,
          createdAt: dto.createdAt,
          licenseNumber: dto.licenseNumber ?? '',
          address: dto.address ?? '',
          companyName: dto.companyName ?? '',
          gstNumber: dto.gstNumber ?? '',
          creditLimit: dto.creditLimit !== undefined ? Number(dto.creditLimit) : 10000,
        });

      case 'FleetManager':
        return new FleetManager({
          id: dto.id,
          name: dto.name,
          email: dto.email,
          phone: dto.phone,
          createdAt: dto.createdAt,
          employeeCode: dto.employeeCode ?? 'EMP-001',
          department: dto.department ?? 'Fleet Operations',
        });

      default:
        throw new ValidationException(
          `Unsupported user role '${String(dto.role)}'.`
        );
    }
  }

  public static rehydrate(record: UserRecord): User {
    return UserFactory.createUser(record);
  }
}
