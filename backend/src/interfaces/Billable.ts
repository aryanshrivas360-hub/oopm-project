import { InvoiceLineItemData } from '../models/types';

/**
 * Contract for any domain entity that can be billed per rental duration.
 * Implemented by Vehicle and overridden across Car, Bike, and Truck.
 */
export interface Billable {
  calculateRentalRate(days: number): number;
  getSubtypeFee(days: number): number;
  calculateInsuranceFee(days: number): number;
  calculateLatePenalty(lateDays: number): number;
  generateLineItems(days: number, includeInsurance: boolean, lateDays?: number): InvoiceLineItemData[];
}
