export type FinderAnswers = {
  machine: 'espresso' | 'capsule' | 'vending'
  drink: 'espresso' | 'milk' | 'both'
  strength: 'gentle' | 'balanced' | 'strong'
}

/** Maps three answers to a product slug, using the catalogue profiles in doc01. */
export function findBlend(a: FinderAnswers): string {
  if (a.machine === 'capsule') return a.strength === 'gentle' ? 'capsules-solo-arabica' : 'capsules-espresso'
  if (a.machine === 'vending') return 'da-super-crema'
  if (a.strength === 'strong') return a.drink === 'milk' ? 'the-bike' : 'extra-bar'
  if (a.strength === 'gentle') return 'super-bar-selected'
  return a.drink === 'milk' ? 'the-bike' : 'super-bar-selected'
}
