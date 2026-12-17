import { ValidationException } from '../exceptions';
import { PricingStrategy, StrategyCalculationResult } from '../interfaces';
import { PricingStrategyType } from '../models/types';

/**
 * Standard weekday pricing policy (no surge, no discount).
 */
export class StandardPricing implements PricingStrategy {
  public readonly type: PricingStrategyType = 'StandardPricing';
  public readonly displayName = 'Standard Tariff';
  public readonly description =
    'Regular daily tariff with zero surge or promotional adjustment.';

  public calculateAdjustment(_baseAmount: number): StrategyCalculationResult {
    return {
      strategyType: this.type,
      label: 'Standard Pricing (0%)',
      adjustmentAmount: 0,
      description: this.description,
    };
  }
}

/**
 * Peak weekend demand pricing policy (+20% surge on base rental amount).
 */
export class WeekendSurgePricing implements PricingStrategy {
  public readonly type: PricingStrategyType = 'WeekendSurgePricing';
  public readonly displayName = 'Weekend Surge (+20%)';
  public readonly description =
    'High-demand weekend pricing adding a 20% surge to the base rental rate.';

  public calculateAdjustment(baseAmount: number): StrategyCalculationResult {
    const surge = Number((baseAmount * 0.2).toFixed(2));
    return {
      strategyType: this.type,
      label: 'Weekend Surge (+20%)',
      adjustmentAmount: surge,
      description: this.description,
    };
  }
}

/**
 * Corporate partner pricing policy (-15% discount on base rental amount).
 */
export class CorporateDiscountPricing implements PricingStrategy {
  public readonly type: PricingStrategyType = 'CorporateDiscountPricing';
  public readonly displayName = 'Corporate Contract (-15%)';
  public readonly description =
    'Preferred enterprise contract tariff giving 15% off base rental charges.';

  public calculateAdjustment(baseAmount: number): StrategyCalculationResult {
    const discount = Number((-baseAmount * 0.15).toFixed(2));
    return {
      strategyType: this.type,
      label: 'Corporate Strategy Discount (-15%)',
      adjustmentAmount: discount,
      description: this.description,
    };
  }
}

/**
 * Helper to resolve a PricingStrategy instance from its enum/string identifier.
 */
export class PricingStrategyFactory {
  public static create(type: PricingStrategyType): PricingStrategy {
    switch (type) {
      case 'StandardPricing':
        return new StandardPricing();
      case 'WeekendSurgePricing':
        return new WeekendSurgePricing();
      case 'CorporateDiscountPricing':
        return new CorporateDiscountPricing();
      default:
        throw new ValidationException(`Unsupported pricing strategy: '${String(type)}'.`);
    }
  }

  public static listStrategies(): Array<{
    type: PricingStrategyType;
    displayName: string;
    description: string;
  }> {
    return [
      new StandardPricing(),
      new WeekendSurgePricing(),
      new CorporateDiscountPricing(),
    ].map((s) => ({
      type: s.type,
      displayName: s.displayName,
      description: s.description,
    }));
  }
}
