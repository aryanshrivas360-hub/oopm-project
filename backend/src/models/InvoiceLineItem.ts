import crypto from 'crypto';
import { ValidationException } from '../exceptions';
import { InvoiceLineItemData } from './types';

/**
 * Composed entity representing one itemized row on a RentalBooking invoice.
 */
export class InvoiceLineItem {
  private readonly _id: string;
  private readonly _label: string;
  private readonly _category: InvoiceLineItemData['category'];
  private readonly _amount: number;

  constructor(params: {
    id?: string;
    label: string;
    category: InvoiceLineItemData['category'];
    amount: number;
  }) {
    if (!params.label || params.label.trim().length < 2) {
      throw new ValidationException('Invoice line item label cannot be empty.');
    }
    if (typeof params.amount !== 'number' || Number.isNaN(params.amount)) {
      throw new ValidationException('Invoice line item amount must be a valid number.');
    }
    this._id = params.id ?? `LI-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    this._label = params.label.trim();
    this._category = params.category;
    this._amount = Number(params.amount.toFixed(2));
  }

  public get id(): string {
    return this._id;
  }

  public get label(): string {
    return this._label;
  }

  public get category(): InvoiceLineItemData['category'] {
    return this._category;
  }

  public get amount(): number {
    return this._amount;
  }

  public toJSON(): InvoiceLineItemData {
    return {
      id: this._id,
      label: this._label,
      category: this._category,
      amount: this._amount,
    };
  }
}
