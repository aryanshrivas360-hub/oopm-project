import {
  InvalidStateException,
  ResourceNotFoundException,
  ValidationException,
} from '../exceptions';
import { Repository } from '../interfaces';
import {
  BookingRecord,
  DomainAction,
  UserRecord,
  Vehicle,
  VehicleRecord,
  VehicleStatus,
  VehicleType,
} from '../models';
import { CreateVehicleDTO, UserFactory, VehicleFactory } from '../patterns';

export interface EnrichedVehicle extends VehicleRecord {
  specsSummary: string;
  needsService: boolean;
}

export class FleetService {
  constructor(
    private readonly vehicleRepo: Repository<VehicleRecord>,
    private readonly userRepo: Repository<UserRecord>,
    private readonly bookingRepo: Repository<BookingRecord>
  ) {}

  private async assertActorPermission(
    actorId: string | undefined,
    action: DomainAction
  ): Promise<void> {
    if (!actorId) return;
    const userRecord = await this.userRepo.findById(actorId);
    if (!userRecord) {
      throw new ResourceNotFoundException('User', actorId);
    }
    const user = UserFactory.rehydrate(userRecord);
    user.assertCanPerform(action);
  }

  private enrich(vehicle: Vehicle): EnrichedVehicle {
    return {
      ...vehicle.toJSON(),
      specsSummary: vehicle.getSpecsSummary(),
      needsService: vehicle.needsService(),
    };
  }

  public async listVehicles(filters?: {
    type?: string;
    status?: string;
    search?: string;
  }): Promise<EnrichedVehicle[]> {
    const records = await this.vehicleRepo.findAll();
    let vehicles = records.map((r) => this.enrich(VehicleFactory.rehydrate(r)));

    if (filters?.type && filters.type !== 'All') {
      vehicles = vehicles.filter((v) => v.type === (filters.type as VehicleType));
    }
    if (filters?.status && filters.status !== 'All') {
      vehicles = vehicles.filter((v) => v.status === (filters.status as VehicleStatus));
    }
    if (filters?.search && filters.search.trim().length > 0) {
      const q = filters.search.trim().toLowerCase();
      vehicles = vehicles.filter(
        (v) =>
          v.brand.toLowerCase().includes(q) ||
          v.model.toLowerCase().includes(q) ||
          v.licensePlate.toLowerCase().includes(q) ||
          v.id.toLowerCase().includes(q)
      );
    }

    return vehicles;
  }

  public async getVehicleById(id: string): Promise<EnrichedVehicle> {
    const record = await this.vehicleRepo.findById(id);
    if (!record) {
      throw new ResourceNotFoundException('Vehicle', id);
    }
    return this.enrich(VehicleFactory.rehydrate(record));
  }

  public async createVehicle(
    dto: CreateVehicleDTO,
    actorId?: string
  ): Promise<EnrichedVehicle> {
    await this.assertActorPermission(actorId, 'ADD_VEHICLE');

    const existing = await this.vehicleRepo.findAll();
    const plate = (dto.licensePlate ?? '').trim().toUpperCase();
    if (existing.some((v) => v.licensePlate === plate)) {
      throw new ValidationException(
        `A vehicle with license plate '${plate}' already exists.`
      );
    }

    const vehicle = VehicleFactory.createVehicle(dto);
    await this.vehicleRepo.save(vehicle.toJSON());
    return this.enrich(vehicle);
  }

  public async updateVehicle(
    id: string,
    patch: Partial<CreateVehicleDTO>,
    actorId?: string
  ): Promise<EnrichedVehicle> {
    await this.assertActorPermission(actorId, 'EDIT_VEHICLE');

    const record = await this.vehicleRepo.findById(id);
    if (!record) {
      throw new ResourceNotFoundException('Vehicle', id);
    }

    const vehicle = VehicleFactory.rehydrate(record);

    if (patch.brand !== undefined) vehicle.brand = patch.brand;
    if (patch.model !== undefined) vehicle.model = patch.model;
    if (patch.year !== undefined) vehicle.year = Number(patch.year);
    if (patch.licensePlate !== undefined) {
      const normalized = patch.licensePlate.trim().toUpperCase();
      const all = await this.vehicleRepo.findAll();
      if (all.some((v) => v.id !== id && v.licensePlate === normalized)) {
        throw new ValidationException(
          `License plate '${normalized}' is already assigned to another vehicle.`
        );
      }
      vehicle.licensePlate = normalized;
    }
    if (patch.baseDailyRate !== undefined) {
      vehicle.baseDailyRate = Number(patch.baseDailyRate);
    }
    if (patch.mileageKm !== undefined) {
      vehicle.mileageKm = Number(patch.mileageKm);
    }

    // Subtype-specific updates via serialized merge + re-validation
    const mergedRecord: VehicleRecord = {
      ...vehicle.toJSON(),
      ...(patch.seats !== undefined ? { seats: Number(patch.seats) } : {}),
      ...(patch.transmission !== undefined ? { transmission: patch.transmission } : {}),
      ...(patch.fuelType !== undefined ? { fuelType: patch.fuelType } : {}),
      ...(patch.engineCc !== undefined ? { engineCc: Number(patch.engineCc) } : {}),
      ...(patch.hasGear !== undefined ? { hasGear: Boolean(patch.hasGear) } : {}),
      ...(patch.bikeType !== undefined ? { bikeType: patch.bikeType } : {}),
      ...(patch.payloadTons !== undefined
        ? { payloadTons: Number(patch.payloadTons) }
        : {}),
      ...(patch.axles !== undefined ? { axles: Number(patch.axles) } : {}),
      ...(patch.hasRefrigeration !== undefined
        ? { hasRefrigeration: Boolean(patch.hasRefrigeration) }
        : {}),
    };

    const revalidated = VehicleFactory.rehydrate(mergedRecord);
    await this.vehicleRepo.update(revalidated.toJSON());
    return this.enrich(revalidated);
  }

  public async deleteVehicle(id: string, actorId?: string): Promise<void> {
    await this.assertActorPermission(actorId, 'DELETE_VEHICLE');

    const record = await this.vehicleRepo.findById(id);
    if (!record) {
      throw new ResourceNotFoundException('Vehicle', id);
    }

    if (record.status === 'Rented') {
      throw new InvalidStateException(
        'Vehicle',
        record.status,
        'Deleted',
        'Cannot delete a vehicle while it is actively rented.'
      );
    }

    const bookings = await this.bookingRepo.findAll();
    const hasActiveBooking = bookings.some(
      (b) => b.vehicleId === id && b.status !== 'Returned'
    );
    if (hasActiveBooking) {
      throw new InvalidStateException(
        'Vehicle',
        record.status,
        'Deleted',
        'Cannot delete a vehicle with active or overdue rental bookings.'
      );
    }

    await this.vehicleRepo.delete(id);
  }

  public async toggleMaintenance(
    id: string,
    payload: {
      description?: string;
      cost?: number;
      technician?: string;
      notes?: string;
    },
    actorId?: string
  ): Promise<EnrichedVehicle> {
    await this.assertActorPermission(actorId, 'TOGGLE_MAINTENANCE');

    const record = await this.vehicleRepo.findById(id);
    if (!record) {
      throw new ResourceNotFoundException('Vehicle', id);
    }

    const vehicle = VehicleFactory.rehydrate(record);

    if (vehicle.status === 'UnderMaintenance') {
      vehicle.completeMaintenance(payload.notes);
    } else {
      vehicle.scheduleMaintenance(
        payload.description ?? 'Routine inspection and preventive servicing',
        payload.cost !== undefined ? Number(payload.cost) : 75,
        payload.technician ?? 'DriveFlow Service Desk'
      );
    }

    await this.vehicleRepo.update(vehicle.toJSON());
    return this.enrich(vehicle);
  }

  public async transitionStatus(
    id: string,
    targetStatus: VehicleStatus,
    actorId?: string
  ): Promise<EnrichedVehicle> {
    await this.assertActorPermission(actorId, 'TOGGLE_MAINTENANCE');
    const record = await this.vehicleRepo.findById(id);
    if (!record) {
      throw new ResourceNotFoundException('Vehicle', id);
    }
    const vehicle = VehicleFactory.rehydrate(record);
    vehicle.transitionStatus(targetStatus);
    await this.vehicleRepo.update(vehicle.toJSON());
    return this.enrich(vehicle);
  }
}
