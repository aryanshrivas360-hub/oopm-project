import { PricingStrategyType } from '../models/types';

export interface StrategyCalculationResult {
  strategyType: PricingStrategyType;
  label: string;
  adjustmentAmount: number; // Positive for surge, negative for discount
  description: string;
}

/**
 * Strategy Pattern contract for dynamic rental pricing policies.
 * Allows switching pricing algorithms at runtime on a RentalBooking.
 */
export interface PricingStrategy {
  readonly type: PricingStrategyType;
  readonly displayName: string;
  readonly description: string;
  calculateAdjustment(baseAmount: number): StrategyCalculationResult;
}
