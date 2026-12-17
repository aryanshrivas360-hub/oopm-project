import {
  ResourceNotFoundException,
  ValidationException,
} from '../exceptions';
import { Repository } from '../interfaces';
import {
  BookingRecord,
  Customer,
  RentalBooking,
  UserRecord,
  Vehicle,
  VehicleRecord,
} from '../models';
import {
  PricingStrategyFactory,
  UserFactory,
  VehicleFactory,
} from '../patterns';
import { RentalService } from './RentalService';

export type ExceptionScenario =
  | 'RENT_ALREADY_RENTED'
  | 'INVALID_BOOKING_TRANSITION'
  | 'MAINTENANCE_ON_RENTED'
  | 'VALIDATION_NEGATIVE_RATE'
  | 'UNAUTHORIZED_CUSTOMER_DELETE'
  | 'RESOURCE_NOT_FOUND';

export class OopInspectorService {
  constructor(
    private readonly vehicleRepo: Repository<VehicleRecord>,
    private readonly userRepo: Repository<UserRecord>,
    private readonly bookingRepo: Repository<BookingRecord>,
    private readonly rentalService: RentalService
  ) {}

  /**
   * Demonstrates Runtime Polymorphism:
   * Holds Car, Bike, and Truck instances behind the abstract `Vehicle` base type
   * and invokes the exact same overridden methods on each.
   */
  public async inspectRuntimePolymorphism(days: number = 3, lateDays: number = 2) {
    if (!Number.isInteger(days) || days < 1 || days > 90) {
      throw new ValidationException('Demo days must be an integer between 1 and 90.');
    }

    const records = await this.vehicleRepo.findAll();
    const vehicles: Vehicle[] = records.map((r) => VehicleFactory.rehydrate(r));

    // Pick first representative of each subtype (plus return all for inspection)
    const representatives: Vehicle[] = [];
    for (const type of ['Car', 'Bike', 'Truck'] as const) {
      const found = vehicles.find((v) => v.getVehicleType() === type);
      if (found) representatives.push(found);
    }

    const results = representatives.map((vehicle: Vehicle) => {
      // Exact same polymorphic calls regardless of concrete runtime class:
      const baseCost = vehicle.calculateRentalRate(days);
      const subtypeFee = vehicle.getSubtypeFee(days);
      const insuranceFee = vehicle.calculateInsuranceFee(days);
      const latePenalty = vehicle.calculateLatePenalty(lateDays);
      const totalWithInsurance = Number(
        (baseCost + subtypeFee + insuranceFee).toFixed(2)
      );

      return {
        id: vehicle.id,
        concreteClass: vehicle.constructor.name,
        vehicleType: vehicle.getVehicleType(),
        label: `${vehicle.brand} ${vehicle.model}`,
        licensePlate: vehicle.licensePlate,
        specsSummary: vehicle.getSpecsSummary(),
        baseDailyRate: vehicle.baseDailyRate,
        days,
        lateDays,
        polymorphicOutputs: {
          calculateRentalRate: baseCost,
          getSubtypeFee: subtypeFee,
          calculateInsuranceFee: insuranceFee,
          calculateLatePenalty: latePenalty,
          totalWithInsurance,
          needsService: vehicle.needsService(),
        },
      };
    });

    return {
      concept: 'Runtime Polymorphism (Method Overriding)',
      explanation:
        'Each object is typed as abstract Vehicle, yet JavaScript/TypeScript dispatches overridden methods on Car, Bike, and Truck at runtime.',
      days,
      lateDays,
      results,
    };
  }

  /**
   * Demonstrates Compile-Time Polymorphism (Method Overloading):
   * Calls both overloaded signatures of Vehicle.calculateRentalCost().
   */
  public async inspectMethodOverloading(params: {
    vehicleId?: string;
    days: number;
    discountCode?: string;
    includeInsurance?: boolean;
  }) {
    const vehicles = await this.vehicleRepo.findAll();
    const targetRecord = params.vehicleId
      ? vehicles.find((v) => v.id === params.vehicleId)
      : vehicles[0];

    if (!targetRecord) {
      throw new ResourceNotFoundException('Vehicle', params.vehicleId ?? 'any');
    }

    const vehicle = VehicleFactory.rehydrate(targetRecord);
    const days = Number(params.days || 3);
    const code = params.discountCode ?? 'DRIVE10';
    const includeInsurance = params.includeInsurance ?? true;

    // Overload 1: calculateRentalCost(days: number): number
    const simpleCost = vehicle.calculateRentalCost(days);

    // Overload 2: calculateRentalCost(days: number, discountCode: string, includeInsurance: boolean): RentalCostPreview
    const detailedBreakdown = vehicle.calculateRentalCost(days, code, includeInsurance);

    return {
      concept: 'Compile-Time Polymorphism (Method Overloading)',
      vehicle: {
        id: vehicle.id,
        className: vehicle.constructor.name,
        label: `${vehicle.brand} ${vehicle.model}`,
      },
      overloadOneCall: `vehicle.calculateRentalCost(${days})`,
      overloadOneResult: simpleCost,
      overloadTwoCall: `vehicle.calculateRentalCost(${days}, "${code}", ${includeInsurance})`,
      overloadTwoResult: detailedBreakdown,
    };
  }

  /**
   * Demonstrates Strategy Pattern live switching and also returns available strategies.
   */
  public async getInspectorContext() {
    const [vehicles, bookings, users] = await Promise.all([
      this.vehicleRepo.findAll(),
      this.bookingRepo.findAll(),
      this.userRepo.findAll(),
    ]);

    return {
      strategies: PricingStrategyFactory.listStrategies(),
      vehicles: vehicles.map((v) => ({
        id: v.id,
        label: `${v.brand} ${v.model} (${v.type})`,
        status: v.status,
        type: v.type,
      })),
      bookings: bookings.map((b) => ({
        id: b.id,
        status: b.status,
        strategyType: b.strategyType,
        totalAmount: b.totalAmount,
        vehicleId: b.vehicleId,
        customerId: b.customerId,
      })),
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
      })),
    };
  }

  /**
   * Executes real invalid domain operations so the frontend can display
   * authentic HTTP 400 / 403 / 404 / 409 custom exception responses from the backend.
   */
  public async triggerExceptionScenario(scenario: ExceptionScenario): Promise<never> {
    const [vehicles, bookings, users] = await Promise.all([
      this.vehicleRepo.findAll(),
      this.bookingRepo.findAll(),
      this.userRepo.findAll(),
    ]);

    switch (scenario) {
      case 'RENT_ALREADY_RENTED': {
        const rentedVehicle = vehicles.find((v) => v.status === 'Rented');
        if (!rentedVehicle) {
          // Construct a vehicle and rent it in-memory to guarantee deterministic demonstration
          const fallback = VehicleFactory.rehydrate(vehicles[0]);
          if (fallback.status === 'Available') fallback.markRented();
          fallback.markRented();
        }
        const customer = users.find(
          (u) => u.role === 'RegularCustomer' || u.role === 'CorporateCustomer'
        );
        await this.rentalService.createBooking({
          customerId: customer!.id,
          vehicleId: rentedVehicle!.id,
          strategyType: 'StandardPricing',
          days: 2,
          includeInsurance: true,
        });
        throw new Error('Expected ResourceUnavailableException was not thrown.');
      }

      case 'INVALID_BOOKING_TRANSITION': {
        const returnedBooking = bookings.find((b) => b.status === 'Returned');
        if (returnedBooking) {
          const customer = users.find((u) => u.id === returnedBooking.customerId)!;
          const vehicle = vehicles.find((v) => v.id === returnedBooking.vehicleId)!;
          const rehydrated = RentalBooking.rehydrate({
            record: returnedBooking,
            customer: UserFactory.rehydrate(customer) as Customer,
            vehicle: VehicleFactory.rehydrate(vehicle),
          });
          rehydrated.transitionStatus('Rented');
        }
        const fallbackVeh = VehicleFactory.rehydrate(vehicles[0]);
        fallbackVeh.transitionStatus('UnderMaintenance');
        fallbackVeh.transitionStatus('Rented');
        throw new Error('Expected InvalidStateException was not thrown.');
      }

      case 'MAINTENANCE_ON_RENTED': {
        const rented = vehicles.find((v) => v.status === 'Rented');
        const veh = VehicleFactory.rehydrate(rented ?? vehicles[0]);
        if (veh.status === 'Available') veh.markRented();
        veh.scheduleMaintenance('Forced oil check while rented', 50, 'Tech');
        throw new Error('Expected InvalidStateException was not thrown.');
      }

      case 'VALIDATION_NEGATIVE_RATE': {
        VehicleFactory.createVehicle({
          type: 'Car',
          brand: 'Honda',
          model: 'Civic',
          year: 2024,
          licensePlate: 'TEST-9999',
          baseDailyRate: -50,
          seats: 5,
          transmission: 'Automatic',
          fuelType: 'Petrol',
        });
        throw new Error('Expected ValidationException was not thrown.');
      }

      case 'UNAUTHORIZED_CUSTOMER_DELETE': {
        const customerRecord = users.find((u) => u.role === 'RegularCustomer');
        if (!customerRecord) {
          throw new ResourceNotFoundException('RegularCustomer', 'none');
        }
        const customer = UserFactory.rehydrate(customerRecord);
        customer.assertCanPerform('DELETE_VEHICLE');
        throw new Error('Expected UnauthorizedActionException was not thrown.');
      }

      case 'RESOURCE_NOT_FOUND': {
        await this.rentalService.getBookingById('BKG-NON-EXISTENT-9999');
        throw new Error('Expected ResourceNotFoundException was not thrown.');
      }

      default:
        throw new ValidationException(`Unknown inspector scenario: '${String(scenario)}'.`);
    }
  }
}
