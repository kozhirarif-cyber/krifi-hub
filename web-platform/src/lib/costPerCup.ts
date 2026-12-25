/**
 * Cost-per-cup calculator for cafés. Uses the public retail price per kg,
 * so it never reveals trade prices; trade accounts pay less.
 */
export type Segment = 'C' | 'B' | 'A'

export type CupInput = {
  pricePerKg: number // IQD
  gramsPerCup: number // coffee dose per drink
  cupsPerDay: number
  drinkPrice: number // what the café charges for the drink, IQD
  openDaysPerMonth?: number
}

export type CupResult = {
  costPerCup: number
  shareOfDrinkPrice: number // 0..1
  kgPerMonth: number
  coffeeCostPerMonth: number
  segment: Segment
}

/** Segment thresholds from the pricing strategy: C under 15 kg, B 15–39 kg, A 40+ kg a month. */
export function segmentForKg(kgPerMonth: number): Segment {
  if (kgPerMonth >= 40) return 'A'
  if (kgPerMonth >= 15) return 'B'
  return 'C'
}

export function costPerCup(input: CupInput): CupResult {
  const days = input.openDaysPerMonth ?? 30
  const costPerCup = (input.pricePerKg * input.gramsPerCup) / 1000
  const kgPerMonth = (input.cupsPerDay * input.gramsPerCup * days) / 1000
  return {
    costPerCup,
    shareOfDrinkPrice: input.drinkPrice > 0 ? costPerCup / input.drinkPrice : 0,
    kgPerMonth,
    coffeeCostPerMonth: kgPerMonth * input.pricePerKg,
    segment: segmentForKg(kgPerMonth),
  }
}
