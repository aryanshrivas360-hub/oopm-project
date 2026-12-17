import {
  InvalidStateException,
  ResourceNotFoundException,
  ValidationException,
} from '../exceptions';
import { Repository } from '../interfaces';
import {
  BookingRecord,
  BookingStatus,
  Customer,
  PaymentData,
  PricingStrategyType,
  RegularCustomer,
  RentalBooking,
  UserRecord,
  VehicleRecord,
  VehicleType,
} from '../models';
import {
  PricingStrategyFactory,
  UserFactory,
  VehicleFactory,
} from '../patterns';

export interface EnrichedBooking extends BookingRecord {
  customerName: string;
  customerRole: string;
  customerTier: string;
  vehicleLabel: string;
  vehiclePlate: string;
  vehicleType: VehicleType;
}

export interface DashboardSummary {
  totalVehicles: number;
  availableVehicles: number;
  rentedVehicles: number;
  maintenanceVehicles: number;
  activeRentals: number;
  overdueRentals: number;
  returnedRentals: number;
  totalRevenue: number;
  collectedRevenue: number;
  pendingRevenue: number;
  totalPenalties: number;
  fleetByType: Array<{
    type: VehicleType;
    total: number;
    available: number;
    rented: number;
    maintenance: number;
  }>;
  recentBookings: EnrichedBooking[];
}

export class RentalService {
  constructor(
    private readonly bookingRepo: Repository<BookingRecord>,
    private readonly vehicleRepo: Repository<VehicleRecord>,
    private readonly userRepo: Repository<UserRecord>
  ) {}

  private async rehydrateBooking(id: string): Promise<{
    booking: RentalBooking;
    customer: Customer;
  }> {
    const record = await this.bookingRepo.findById(id);
    if (!record) {
      throw new ResourceNotFoundException('RentalBooking', id);
    }

    const [userRecord, vehicleRecord] = await Promise.all([
      this.userRepo.findById(record.customerId),
      this.vehicleRepo.findById(record.vehicleId),
    ]);

    if (!userRecord) {
      throw new ResourceNotFoundException('Customer', record.customerId);
    }
    if (!vehicleRecord) {
      throw new ResourceNotFoundException('Vehicle', record.vehicleId);
    }

    const customer = UserFactory.rehydrate(userRecord) as Customer;
    const vehicle = VehicleFactory.rehydrate(vehicleRecord);

    return {
      booking: RentalBooking.rehydrate({ record, customer, vehicle }),
      customer,
    };
  }

  private enrichRecord(
    record: BookingRecord,
    usersMap: Map<string, UserRecord>,
    vehiclesMap: Map<string, VehicleRecord>
  ): EnrichedBooking {
    const userRec = usersMap.get(record.customerId);
    const vehRec = vehiclesMap.get(record.vehicleId);
    const customer = userRec ? (UserFactory.rehydrate(userRec) as Customer) : null;

    return {
      ...record,
      customerName: userRec?.name ?? 'Unknown Customer',
      customerRole: userRec?.role ?? 'RegularCustomer',
      customerTier: customer ? customer.getCustomerTier() : 'Unknown',
      vehicleLabel: vehRec ? `${vehRec.brand} ${vehRec.model}` : 'Unknown Vehicle',
      vehiclePlate: vehRec?.licensePlate ?? '-',
      vehicleType: vehRec?.type ?? 'Car',
    };
  }

  public async listBookings(status?: string): Promise<EnrichedBooking[]> {
    const [bookings, users, vehicles] = await Promise.all([
      this.bookingRepo.findAll(),
      this.userRepo.findAll(),
      this.vehicleRepo.findAll(),
    ]);

    const usersMap = new Map(users.map((u) => [u.id, u]));
    const vehiclesMap = new Map(vehicles.map((v) => [v.id, v]));

    let result = bookings.map((b) => this.enrichRecord(b, usersMap, vehiclesMap));
    if (status && status !== 'All') {
      result = result.filter((b) => b.status === (status as BookingStatus));
    }

    return result.sort(
      (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
    );
  }

  public async getBookingById(id: string): Promise<EnrichedBooking> {
    const record = await this.bookingRepo.findById(id);
    if (!record) {
      throw new ResourceNotFoundException('RentalBooking', id);
    }
    const [users, vehicles] = await Promise.all([
      this.userRepo.findAll(),
      this.vehicleRepo.findAll(),
    ]);
    return this.enrichRecord(
      record,
      new Map(users.map((u) => [u.id, u])),
      new Map(vehicles.map((v) => [v.id, v]))
    );
  }

  public async createBooking(dto: {
    customerId: string;
    vehicleId: string;
    strategyType: PricingStrategyType;
    days: number;
    includeInsurance: boolean;
    discountCode?: string | null;
    paymentMethod?: PaymentData['method'];
  }): Promise<EnrichedBooking> {
    if (!dto.customerId || !dto.vehicleId) {
      throw new ValidationException('Both customerId and vehicleId are required.');
    }

    const [userRecord, vehicleRecord] = await Promise.all([
      this.userRepo.findById(dto.customerId),
      this.vehicleRepo.findById(dto.vehicleId),
    ]);

    if (!userRecord) {
      throw new ResourceNotFoundException('Customer', dto.customerId);
    }
    if (
      userRecord.role !== 'RegularCustomer' &&
      userRecord.role !== 'CorporateCustomer'
    ) {
      throw new ValidationException('Only Customer accounts can create rental bookings.');
    }
    if (!vehicleRecord) {
      throw new ResourceNotFoundException('Vehicle', dto.vehicleId);
    }

    const customer = UserFactory.rehydrate(userRecord) as Customer;
    const vehicle = VehicleFactory.rehydrate(vehicleRecord);
    const strategy = PricingStrategyFactory.create(
      dto.strategyType ?? 'StandardPricing'
    );

    const booking = RentalBooking.create({
      customer,
      vehicle,
      strategy,
      days: Number(dto.days),
      includeInsurance: Boolean(dto.includeInsurance),
      discountCode: dto.discountCode,
      paymentMethod: dto.paymentMethod,
    });

    await this.vehicleRepo.update(vehicle.toJSON());
    await this.bookingRepo.save(booking.toJSON());

    return this.getBookingById(booking.id);
  }

  public async switchStrategy(
    bookingId: string,
    strategyType: PricingStrategyType
  ): Promise<EnrichedBooking> {
    const { booking } = await this.rehydrateBooking(bookingId);
    const newStrategy = PricingStrategyFactory.create(strategyType);
    booking.setPricingStrategy(newStrategy);
    await this.bookingRepo.update(booking.toJSON());
    return this.getBookingById(booking.id);
  }

  public async markOverdue(
    bookingId: string,
    lateDays: number
  ): Promise<EnrichedBooking> {
    const { booking } = await this.rehydrateBooking(bookingId);
    booking.markOverdue(Number(lateDays));
    await this.bookingRepo.update(booking.toJSON());
    return this.getBookingById(booking.id);
  }

  public async processReturn(
    bookingId: string,
    options: {
      lateDays?: number;
      addedKm?: number;
      paymentMethod?: PaymentData['method'];
      settlePayment?: boolean;
    }
  ): Promise<EnrichedBooking> {
    const { booking, customer } = await this.rehydrateBooking(bookingId);
    booking.processReturn({
      lateDays: options.lateDays !== undefined ? Number(options.lateDays) : undefined,
      addedKm: options.addedKm !== undefined ? Number(options.addedKm) : undefined,
      paymentMethod: options.paymentMethod,
      settlePayment: options.settlePayment,
    });

    // Reward loyalty points to RegularCustomer on successful return
    if (customer instanceof RegularCustomer) {
      customer.addLoyaltyPoints(25);
      await this.userRepo.update(customer.toJSON());
    }

    await this.vehicleRepo.update(booking.vehicle.toJSON());
    await this.bookingRepo.update(booking.toJSON());
    return this.getBookingById(booking.id);
  }

  public async settlePayment(
    bookingId: string,
    method?: PaymentData['method']
  ): Promise<EnrichedBooking> {
    const { booking } = await this.rehydrateBooking(bookingId);
    booking.settlePayment(method);
    await this.bookingRepo.update(booking.toJSON());
    return this.getBookingById(booking.id);
  }

  public async deleteBooking(bookingId: string): Promise<void> {
    const record = await this.bookingRepo.findById(bookingId);
    if (!record) {
      throw new ResourceNotFoundException('RentalBooking', bookingId);
    }
    if (record.status !== 'Returned') {
      throw new InvalidStateException(
        'RentalBooking',
        record.status,
        'Deleted',
        'Only returned bookings can be archived/deleted. Return the vehicle first.'
      );
    }
    await this.bookingRepo.delete(bookingId);
  }

  public async getDashboardSummary(): Promise<DashboardSummary> {
    const [vehicles, bookings, users] = await Promise.all([
      this.vehicleRepo.findAll(),
      this.bookingRepo.findAll(),
      this.userRepo.findAll(),
    ]);

    const usersMap = new Map(users.map((u) => [u.id, u]));
    const vehiclesMap = new Map(vehicles.map((v) => [v.id, v]));

    const availableVehicles = vehicles.filter((v) => v.status === 'Available').length;
    const rentedVehicles = vehicles.filter((v) => v.status === 'Rented').length;
    const maintenanceVehicles = vehicles.filter(
      (v) => v.status === 'UnderMaintenance'
    ).length;

    const activeRentals = bookings.filter((b) => b.status === 'Rented').length;
    const overdueRentals = bookings.filter((b) => b.status === 'Overdue').length;
    const returnedRentals = bookings.filter((b) => b.status === 'Returned').length;

    const totalRevenue = Number(
      bookings.reduce((sum, b) => sum + b.totalAmount, 0).toFixed(2)
    );
    const collectedRevenue = Number(
      bookings
        .filter((b) => b.payment.status === 'Paid')
        .reduce((sum, b) => sum + b.totalAmount, 0)
        .toFixed(2)
    );
    const pendingRevenue = Number((totalRevenue - collectedRevenue).toFixed(2));
    const totalPenalties = Number(
      bookings
        .flatMap((b) => b.lineItems)
        .filter((li) => li.category === 'LatePenalty')
        .reduce((sum, li) => sum + li.amount, 0)
        .toFixed(2)
    );

    const types: VehicleType[] = ['Car', 'Bike', 'Truck'];
    const fleetByType = types.map((type) => {
      const subset = vehicles.filter((v) => v.type === type);
      return {
        type,
        total: subset.length,
        available: subset.filter((v) => v.status === 'Available').length,
        rented: subset.filter((v) => v.status === 'Rented').length,
        maintenance: subset.filter((v) => v.status === 'UnderMaintenance').length,
      };
    });

    const recentBookings = bookings
      .map((b) => this.enrichRecord(b, usersMap, vehiclesMap))
      .sort(
        (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
      )
      .slice(0, 5);

    return {
      totalVehicles: vehicles.length,
      availableVehicles,
      rentedVehicles,
      maintenanceVehicles,
      activeRentals,
      overdueRentals,
      returnedRentals,
      totalRevenue,
      collectedRevenue,
      pendingRevenue,
      totalPenalties,
      fleetByType,
      recentBookings,
    };
  }
}
