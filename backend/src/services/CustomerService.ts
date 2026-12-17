import {
  InvalidStateException,
  ResourceNotFoundException,
  ValidationException,
} from '../exceptions';
import { Repository } from '../interfaces';
import {
  BookingRecord,
  Customer,
  UserRecord,
  UserRole,
} from '../models';
import { CreateUserDTO, UserFactory } from '../patterns';

export interface EnrichedCustomer extends UserRecord {
  tierLabel: string;
  discountRate: number;
  maxAllowedDays: number;
  totalBookings: number;
  activeBookings: number;
  totalSpent: number;
}

export class CustomerService {
  constructor(
    private readonly userRepo: Repository<UserRecord>,
    private readonly bookingRepo: Repository<BookingRecord>
  ) {}

  private enrichCustomer(
    customer: Customer,
    bookings: BookingRecord[]
  ): EnrichedCustomer {
    const customerBookings = bookings.filter((b) => b.customerId === customer.id);
    const activeCount = customerBookings.filter((b) => b.status !== 'Returned').length;
    const totalSpent = Number(
      customerBookings.reduce((sum, b) => sum + b.totalAmount, 0).toFixed(2)
    );

    return {
      ...customer.toJSON(),
      tierLabel: customer.getCustomerTier(),
      discountRate: customer.getDiscountRate(),
      maxAllowedDays: customer.getMaxAllowedDays(),
      totalBookings: customerBookings.length,
      activeBookings: activeCount,
      totalSpent,
    };
  }

  public async listAllUsers(role?: UserRole): Promise<UserRecord[]> {
    const records = await this.userRepo.findAll();
    const filtered = role ? records.filter((u) => u.role === role) : records;
    return filtered.map((r) => UserFactory.rehydrate(r).toJSON());
  }

  public async listCustomers(): Promise<EnrichedCustomer[]> {
    const [users, bookings] = await Promise.all([
      this.userRepo.findAll(),
      this.bookingRepo.findAll(),
    ]);

    return users
      .filter((u) => u.role === 'RegularCustomer' || u.role === 'CorporateCustomer')
      .map((u) => {
        const instance = UserFactory.rehydrate(u) as Customer;
        return this.enrichCustomer(instance, bookings);
      });
  }

  public async getCustomerWithHistory(id: string): Promise<{
    customer: EnrichedCustomer;
    bookings: BookingRecord[];
  }> {
    const record = await this.userRepo.findById(id);
    if (
      !record ||
      (record.role !== 'RegularCustomer' && record.role !== 'CorporateCustomer')
    ) {
      throw new ResourceNotFoundException('Customer', id);
    }
    const bookings = await this.bookingRepo.findAll();
    const customer = UserFactory.rehydrate(record) as Customer;
    const history = bookings.filter((b) => b.customerId === id);

    return {
      customer: this.enrichCustomer(customer, bookings),
      bookings: history,
    };
  }

  public async createCustomer(dto: CreateUserDTO): Promise<EnrichedCustomer> {
    if (dto.role !== 'RegularCustomer' && dto.role !== 'CorporateCustomer') {
      throw new ValidationException(
        "Customer role must be 'RegularCustomer' or 'CorporateCustomer'."
      );
    }

    const existing = await this.userRepo.findAll();
    const normalizedEmail = (dto.email ?? '').trim().toLowerCase();
    if (existing.some((u) => u.email === normalizedEmail)) {
      throw new ValidationException(
        `A user with email '${normalizedEmail}' already exists.`
      );
    }

    const customer = UserFactory.createUser(dto) as Customer;
    await this.userRepo.save(customer.toJSON());
    return this.enrichCustomer(customer, []);
  }

  public async updateCustomer(
    id: string,
    patch: Partial<CreateUserDTO>
  ): Promise<EnrichedCustomer> {
    const record = await this.userRepo.findById(id);
    if (
      !record ||
      (record.role !== 'RegularCustomer' && record.role !== 'CorporateCustomer')
    ) {
      throw new ResourceNotFoundException('Customer', id);
    }

    const merged: CreateUserDTO = {
      ...record,
      ...patch,
      id: record.id,
      role: record.role,
    };

    const updated = UserFactory.createUser(merged) as Customer;
    await this.userRepo.update(updated.toJSON());
    const bookings = await this.bookingRepo.findAll();
    return this.enrichCustomer(updated, bookings);
  }

  public async deleteCustomer(id: string): Promise<void> {
    const record = await this.userRepo.findById(id);
    if (
      !record ||
      (record.role !== 'RegularCustomer' && record.role !== 'CorporateCustomer')
    ) {
      throw new ResourceNotFoundException('Customer', id);
    }

    const bookings = await this.bookingRepo.findAll();
    const hasActive = bookings.some(
      (b) => b.customerId === id && b.status !== 'Returned'
    );
    if (hasActive) {
      throw new InvalidStateException(
        'Customer',
        'HasActiveRentals',
        'Deleted',
        'Cannot delete a customer with active or overdue rental bookings.'
      );
    }

    await this.userRepo.delete(id);
  }
}
