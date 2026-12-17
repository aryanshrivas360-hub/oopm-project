import { ValidationException } from '../exceptions';
import { Bike, Car, Truck, Vehicle } from '../models';
import { VehicleRecord, VehicleType } from '../models/types';

export interface CreateVehicleDTO {
  id?: string;
  type: VehicleType;
  brand: string;
  model: string;
  year: number;
  licensePlate: string;
  baseDailyRate: number;
  mileageKm?: number;
  // Car
  seats?: number;
  transmission?: 'Automatic' | 'Manual';
  fuelType?: 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid';
  // Bike
  engineCc?: number;
  hasGear?: boolean;
  bikeType?: 'Cruiser' | 'Sport' | 'Commuter';
  // Truck
  payloadTons?: number;
  axles?: number;
  hasRefrigeration?: boolean;
}

/**
 * Factory Pattern: Centralizes creation and JSON rehydration of Car, Bike, and Truck
 * subclasses so services/controllers never couple to concrete vehicle constructors.
 */
export class VehicleFactory {
  public static createVehicle(dto: CreateVehicleDTO): Vehicle {
    switch (dto.type) {
      case 'Car':
        return new Car({
          id: dto.id,
          brand: dto.brand,
          model: dto.model,
          year: Number(dto.year),
          licensePlate: dto.licensePlate,
          baseDailyRate: Number(dto.baseDailyRate),
          mileageKm: dto.mileageKm !== undefined ? Number(dto.mileageKm) : 0,
          seats: dto.seats !== undefined ? Number(dto.seats) : 5,
          transmission: dto.transmission ?? 'Automatic',
          fuelType: dto.fuelType ?? 'Petrol',
        });

      case 'Bike':
        return new Bike({
          id: dto.id,
          brand: dto.brand,
          model: dto.model,
          year: Number(dto.year),
          licensePlate: dto.licensePlate,
          baseDailyRate: Number(dto.baseDailyRate),
          mileageKm: dto.mileageKm !== undefined ? Number(dto.mileageKm) : 0,
          engineCc: dto.engineCc !== undefined ? Number(dto.engineCc) : 150,
          hasGear: dto.hasGear !== undefined ? Boolean(dto.hasGear) : true,
          bikeType: dto.bikeType ?? 'Commuter',
        });

      case 'Truck':
        return new Truck({
          id: dto.id,
          brand: dto.brand,
          model: dto.model,
          year: Number(dto.year),
          licensePlate: dto.licensePlate,
          baseDailyRate: Number(dto.baseDailyRate),
          mileageKm: dto.mileageKm !== undefined ? Number(dto.mileageKm) : 0,
          payloadTons: dto.payloadTons !== undefined ? Number(dto.payloadTons) : 3,
          axles: dto.axles !== undefined ? Number(dto.axles) : 2,
          hasRefrigeration:
            dto.hasRefrigeration !== undefined ? Boolean(dto.hasRefrigeration) : false,
        });

      default:
        throw new ValidationException(
          `Unknown vehicle type '${String(dto.type)}'. Expected Car, Bike, or Truck.`
        );
    }
  }

  /**
   * Rehydrates a persisted JSON VehicleRecord back into its rich OOP class instance.
   */
  public static rehydrate(record: VehicleRecord): Vehicle {
    switch (record.type) {
      case 'Car':
        return new Car({
          id: record.id,
          brand: record.brand,
          model: record.model,
          year: record.year,
          licensePlate: record.licensePlate,
          baseDailyRate: record.baseDailyRate,
          status: record.status,
          mileageKm: record.mileageKm,
          maintenanceLogs: record.maintenanceLogs,
          seats: record.seats ?? 5,
          transmission: record.transmission ?? 'Automatic',
          fuelType: record.fuelType ?? 'Petrol',
        });

      case 'Bike':
        return new Bike({
          id: record.id,
          brand: record.brand,
          model: record.model,
          year: record.year,
          licensePlate: record.licensePlate,
          baseDailyRate: record.baseDailyRate,
          status: record.status,
          mileageKm: record.mileageKm,
          maintenanceLogs: record.maintenanceLogs,
          engineCc: record.engineCc ?? 150,
          hasGear: record.hasGear ?? true,
          bikeType: record.bikeType ?? 'Commuter',
        });

      case 'Truck':
        return new Truck({
          id: record.id,
          brand: record.brand,
          model: record.model,
          year: record.year,
          licensePlate: record.licensePlate,
          baseDailyRate: record.baseDailyRate,
          status: record.status,
          mileageKm: record.mileageKm,
          maintenanceLogs: record.maintenanceLogs,
          payloadTons: record.payloadTons ?? 3,
          axles: record.axles ?? 2,
          hasRefrigeration: record.hasRefrigeration ?? false,
        });

      default:
        throw new ValidationException(`Corrupted vehicle record type: ${String(record.type)}`);
    }
  }
}
