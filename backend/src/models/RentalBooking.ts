import crypto from 'crypto';
import { InvalidStateException, ValidationException } from '../exceptions';
import { PricingStrategy } from '../interfaces';
import { PricingStrategyFactory } from '../patterns/PricingStrategies';
import { Customer } from './Customer';
import { InvoiceLineItem } from './InvoiceLineItem';
import { Payment } from './Payment';
import {
  BookingRecord,
  BookingStatus,
  Identifiable,
  InvoiceLineItemData,
  PaymentData,
  PricingStrategyType,
} from './types';
import { Vehicle } from './Vehicle';

const TAX_RATE = 0.1; // 10% service tax

const PROMO_CODES: Record<string, number> = {
  DRIVE10: 0.1,
  STUDENT15: 0.15,
  VIP20: 0.2,
};

export interface CreateBookingParams {
  id?: string;
  customer: Customer;
  vehicle: Vehicle;
  strategy: PricingStrategy;
  days: number;
  includeInsurance: boolean;
  discountCode?: string | null;
  paymentMethod?: PaymentData['method'];
  startDate?: string;
}

export interface RehydrateBookingParams {
  record: BookingRecord;
  customer: Customer;
  vehicle: Vehicle;
}

/**
 * Core Domain Aggregate & Composite Entity:
 *  - Aggregates Customer (reference) and Vehicle (reference).
 *  - Composes InvoiceLineItem[] and Payment (strictly owned lifecycle).
 *  - Uses PricingStrategy (Strategy Pattern) for dynamic tariff calculation.
 *  - Enforces booking lifecycle state machine: Rented -> Overdue -> Returned.
 */
export class RentalBooking implements Identifiable {
  private readonly _id: string;
  private readonly _customer: Customer;
  private readonly _vehicle: Vehicle;
  private _status: BookingStatus;
  private _strategy: PricingStrategy;
  private _days: number;
  private _lateDays: number;
  private _includeInsurance: boolean;
  private _discountCode: string | null;
  private readonly _startDate: string;
  private readonly _dueDate: string;
  private _returnedAt: string | null;

  // Composition: owned value objects/entities
  private _lineItems: InvoiceLineItem[];
  private readonly _payment: Payment;

  private _subtotal: number;
  private _taxAmount: number;
  private _totalAmount: number;

  private constructor(params: {
    id: string;
    customer: Customer;
    vehicle: Vehicle;
    status: BookingStatus;
    strategy: PricingStrategy;
    days: number;
    lateDays: number;
    includeInsurance: boolean;
    discountCode: string | null;
    startDate: string;
    dueDate: string;
    returnedAt: string | null;
    lineItems: InvoiceLineItem[];
    payment: Payment;
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
  }) {
    this._id = params.id;
    this._customer = params.customer;
    this._vehicle = params.vehicle;
    this._status = params.status;
    this._strategy = params.strategy;
    this._days = params.days;
    this._lateDays = params.lateDays;
    this._includeInsurance = params.includeInsurance;
    this._discountCode = params.discountCode;
    this._startDate = params.startDate;
    this._dueDate = params.dueDate;
    this._returnedAt = params.returnedAt;
    this._lineItems = params.lineItems;
    this._payment = params.payment;
    this._subtotal = params.subtotal;
    this._taxAmount = params.taxAmount;
    this._totalAmount = params.totalAmount;
  }

  /**
   * Factory method for creating a brand-new booking.
   * Enforces customer max-day limits, vehicle availability, and generates initial invoice.
   */
  public static create(params: CreateBookingParams): RentalBooking {
    if (!Number.isInteger(params.days) || params.days < 1) {
      throw new ValidationException('Rental duration must be at least 1 integer day.');
    }

    const maxDays = params.customer.getMaxAllowedDays();
    if (params.days > maxDays) {
      throw new ValidationException(
        `${params.customer.getRole()} '${params.customer.name}' can rent for at most ${maxDays} days (requested ${params.days}).`
      );
    }

    // State transition on aggregated Vehicle (Available -> Rented)
    params.vehicle.markRented();

    const start = params.startDate ? new Date(params.startDate) : new Date();
    const due = new Date(start.getTime() + params.days * 24 * 60 * 60 * 1000);
    const normalizedCode = params.discountCode?.trim().toUpperCase() || null;

    if (normalizedCode && !PROMO_CODES[normalizedCode]) {
      // Roll back vehicle status if promo validation fails
      params.vehicle.markReturned(0);
      throw new ValidationException(
        `Invalid promo code '${normalizedCode}'. Valid codes: ${Object.keys(PROMO_CODES).join(', ')}.`
      );
    }

    const booking = new RentalBooking({
      id: params.id ?? `BKG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      customer: params.customer,
      vehicle: params.vehicle,
      status: 'Rented',
      strategy: params.strategy,
      days: params.days,
      lateDays: 0,
      includeInsurance: params.includeInsurance,
      discountCode: normalizedCode,
      startDate: start.toISOString(),
      dueDate: due.toISOString(),
      returnedAt: null,
      lineItems: [],
      payment: new Payment({
        amount: 0,
        method:
          params.paymentMethod ??
          (params.customer.getRole() === 'CorporateCustomer' ? 'CorporateCredit' : 'Card'),
        status: 'Pending',
      }),
      subtotal: 0,
      taxAmount: 0,
      totalAmount: 0,
    });

    booking.recalculateInvoice();
    return booking;
  }

  public static rehydrate(params: RehydrateBookingParams): RentalBooking {
    const { record, customer, vehicle } = params;
    return new RentalBooking({
      id: record.id,
      customer,
      vehicle,
      status: record.status,
      strategy: PricingStrategyFactory.create(record.strategyType),
      days: record.days,
      lateDays: record.lateDays,
      includeInsurance: record.includeInsurance,
      discountCode: record.discountCode,
      startDate: record.startDate,
      dueDate: record.dueDate,
      returnedAt: record.returnedAt,
      lineItems: record.lineItems.map((li) => new InvoiceLineItem(li)),
      payment: new Payment(record.payment),
      subtotal: record.subtotal,
      taxAmount: record.taxAmount,
      totalAmount: record.totalAmount,
    });
  }

  // --- Encapsulated Getters ---

  public get id(): string {
    return this._id;
  }

  public get customer(): Customer {
    return this._customer;
  }

  public get vehicle(): Vehicle {
    return this._vehicle;
  }

  public get status(): BookingStatus {
    return this._status;
  }

  public get strategyType(): PricingStrategyType {
    return this._strategy.type;
  }

  public get days(): number {
    return this._days;
  }

  public get lateDays(): number {
    return this._lateDays;
  }

  public get includeInsurance(): boolean {
    return this._includeInsurance;
  }

  public get discountCode(): string | null {
    return this._discountCode;
  }

  public get startDate(): string {
    return this._startDate;
  }

  public get dueDate(): string {
    return this._dueDate;
  }

  public get returnedAt(): string | null {
    return this._returnedAt;
  }

  public get subtotal(): number {
    return this._subtotal;
  }

  public get taxAmount(): number {
    return this._taxAmount;
  }

  public get totalAmount(): number {
    return this._totalAmount;
  }

  public getLineItems(): InvoiceLineItemData[] {
    return this._lineItems.map((li) => li.toJSON());
  }

  public getPayment(): PaymentData {
    return this._payment.toJSON();
  }

  // --- Strategy Pattern Switching ---

  /**
   * Dynamically switches PricingStrategy at runtime and recalculates invoice line items.
   */
  public setPricingStrategy(newStrategy: PricingStrategy): void {
    if (this._status === 'Returned') {
      throw new InvalidStateException(
        'RentalBooking',
        this._status,
        this._status,
        'Cannot change pricing strategy on an already returned booking.'
      );
    }
    this._strategy = newStrategy;
    this.recalculateInvoice();
  }

  // --- Domain State Machine Transitions ---

  /**
   * Transitions booking from Rented -> Overdue and applies late penalty.
   */
  public markOverdue(lateDays: number): void {
    if (this._status !== 'Rented') {
      throw new InvalidStateException(
        'RentalBooking',
        this._status,
        'Overdue',
        `Only 'Rented' bookings can become 'Overdue' (current state: '${this._status}').`
      );
    }
    if (!Number.isInteger(lateDays) || lateDays < 1) {
      throw new ValidationException('Overdue days must be at least 1 integer day.');
    }
    this._lateDays = lateDays;
    this._status = 'Overdue';
    this.recalculateInvoice();
  }

  /**
   * Transitions booking from Rented/Overdue -> Returned, updates Vehicle state & odometer,
   * recalculates final late fees, and settles payment if requested.
   */
  public processReturn(options: {
    lateDays?: number;
    addedKm?: number;
    paymentMethod?: PaymentData['method'];
    settlePayment?: boolean;
  }): void {
    if (this._status === 'Returned') {
      throw new InvalidStateException(
        'RentalBooking',
        this._status,
        'Returned',
        'This booking has already been returned.'
      );
    }

    const finalLateDays =
      options.lateDays !== undefined ? options.lateDays : this._lateDays;
    if (!Number.isInteger(finalLateDays) || finalLateDays < 0) {
      throw new ValidationException('Late days must be a non-negative integer.');
    }

    this._lateDays = finalLateDays;
    this._status = 'Returned';
    this._returnedAt = new Date().toISOString();

    this._vehicle.markReturned(options.addedKm ?? this._days * 65);
    this.recalculateInvoice();

    if (options.settlePayment !== false && this._payment.status === 'Pending') {
      this._payment.settle(options.paymentMethod);
    }
  }

  /**
   * Validates arbitrary status transition requests (used by OOP Inspector).
   */
  public transitionStatus(targetStatus: BookingStatus, lateDays: number = 1): void {
    if (targetStatus === 'Overdue') {
      this.markOverdue(lateDays);
      return;
    }
    if (targetStatus === 'Returned') {
      this.processReturn({ lateDays: this._lateDays, settlePayment: true });
      return;
    }
    throw new InvalidStateException(
      'RentalBooking',
      this._status,
      targetStatus,
      `Booking cannot transition from '${this._status}' to '${targetStatus}'.`
    );
  }

  public settlePayment(method?: PaymentData['method']): void {
    this._payment.settle(method);
  }

  /**
   * Rebuilds composed InvoiceLineItem[] from Vehicle (Billable), PricingStrategy,
   * Customer tier discount, Promo code, Late penalty, and Tax.
   */
  public recalculateInvoice(): void {
    const baseRate = this._vehicle.calculateRentalRate(this._days);
    const vehicleItems = this._vehicle
      .generateLineItems(this._days, this._includeInsurance, this._lateDays)
      .map((item) => new InvoiceLineItem(item));

    // Strategy Pattern adjustment
    const strategyResult = this._strategy.calculateAdjustment(baseRate);
    if (strategyResult.adjustmentAmount !== 0) {
      vehicleItems.push(
        new InvoiceLineItem({
          label: strategyResult.label,
          category: 'StrategyAdjustment',
          amount: strategyResult.adjustmentAmount,
        })
      );
    }

    // Polymorphic Customer tier discount
    const customerDiscountRate = this._customer.getDiscountRate();
    if (customerDiscountRate > 0) {
      const discountAmt = Number((-baseRate * customerDiscountRate).toFixed(2));
      vehicleItems.push(
        new InvoiceLineItem({
          label: `${this._customer.getCustomerTier()}`,
          category: 'CustomerDiscount',
          amount: discountAmt,
        })
      );
    }

    // Promo code discount
    if (this._discountCode && PROMO_CODES[this._discountCode]) {
      const promoAmt = Number((-baseRate * PROMO_CODES[this._discountCode]).toFixed(2));
      vehicleItems.push(
        new InvoiceLineItem({
          label: `Promo Code (${this._discountCode} - ${PROMO_CODES[this._discountCode] * 100}% off)`,
          category: 'PromoDiscount',
          amount: promoAmt,
        })
      );
    }

    const rawSubtotal = vehicleItems.reduce((sum, item) => sum + item.amount, 0);
    const clampedSubtotal = Number(Math.max(0, rawSubtotal).toFixed(2));
    const taxAmount = Number((clampedSubtotal * TAX_RATE).toFixed(2));
    const totalAmount = Number((clampedSubtotal + taxAmount).toFixed(2));

    vehicleItems.push(
      new InvoiceLineItem({
        label: `Service Tax (${TAX_RATE * 100}%)`,
        category: 'Tax',
        amount: taxAmount,
      })
    );

    this._lineItems = vehicleItems;
    this._subtotal = clampedSubtotal;
    this._taxAmount = taxAmount;
    this._totalAmount = totalAmount;
    this._payment.updateAmount(totalAmount);
  }

  public toJSON(): BookingRecord {
    return {
      id: this._id,
      customerId: this._customer.id,
      vehicleId: this._vehicle.id,
      status: this._status,
      strategyType: this._strategy.type,
      days: this._days,
      lateDays: this._lateDays,
      includeInsurance: this._includeInsurance,
      discountCode: this._discountCode,
      startDate: this._startDate,
      dueDate: this._dueDate,
      returnedAt: this._returnedAt,
      lineItems: this.getLineItems(),
      payment: this.getPayment(),
      subtotal: this._subtotal,
      taxAmount: this._taxAmount,
      totalAmount: this._totalAmount,
    };
  }
}
