import crypto from 'crypto';
import { InvalidStateException, ValidationException } from '../exceptions';
import { PaymentData, PaymentStatus } from './types';

/**
 * Composed entity owned by a RentalBooking.
 * Tracks invoice settlement amount, payment method, and status.
 */
export class Payment {
  private readonly _id: string;
  private _amount: number;
  private _method: PaymentData['method'];
  private _status: PaymentStatus;
  private readonly _transactionRef: string;
  private _paidAt: string | null;

  constructor(params: {
    id?: string;
    amount: number;
    method?: PaymentData['method'];
    status?: PaymentStatus;
    transactionRef?: string;
    paidAt?: string | null;
  }) {
    if (typeof params.amount !== 'number' || Number.isNaN(params.amount) || params.amount < 0) {
      throw new ValidationException('Payment amount must be a non-negative number.');
    }
    this._id = params.id ?? `PAY-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    this._amount = Number(params.amount.toFixed(2));
    this._method = params.method ?? 'Card';
    this._status = params.status ?? 'Pending';
    this._transactionRef =
      params.transactionRef ?? `TXN-${crypto.randomUUID().slice(0, 10).toUpperCase()}`;
    this._paidAt = params.paidAt ?? null;
  }

  public get id(): string {
    return this._id;
  }

  public get amount(): number {
    return this._amount;
  }

  public get method(): PaymentData['method'] {
    return this._method;
  }

  public get status(): PaymentStatus {
    return this._status;
  }

  public get transactionRef(): string {
    return this._transactionRef;
  }

  public get paidAt(): string | null {
    return this._paidAt;
  }

  public updateAmount(newAmount: number): void {
    if (newAmount < 0 || Number.isNaN(newAmount)) {
      throw new ValidationException('Updated payment amount cannot be negative.');
    }
    this._amount = Number(newAmount.toFixed(2));
  }

  public settle(method?: PaymentData['method']): void {
    if (this._status === 'Paid') {
      throw new InvalidStateException(
        'Payment',
        this._status,
        'Paid',
        'Payment has already been settled.'
      );
    }
    if (method) {
      this._method = method;
    }
    this._status = 'Paid';
    this._paidAt = new Date().toISOString();
  }

  public toJSON(): PaymentData {
    return {
      id: this._id,
      amount: this._amount,
      method: this._method,
      status: this._status,
      transactionRef: this._transactionRef,
      paidAt: this._paidAt,
    };
  }
}
