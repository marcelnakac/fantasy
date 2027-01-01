// Prices are stored as integer tenths of a million (73 = 7,3 M€).
export const MIN_PRICE = 40
export const TOP_PRICE = 100
export const MAX_PRICE = 110

// Minutes act as a small tie-breaker so equal-point players do not all share one price.
export function scoreOf(points, minutes) {
  return Math.max(0, points) + Math.min(minutes, 1800) / 600
}

// Best player of a league gets TOP_PRICE, everyone else is scaled by score; floor is MIN_PRICE.
export function priceFromScore(score, topScore) {
  if (topScore <= 0) return MIN_PRICE
  const ratio = Math.min(1, score / topScore)
  const raw = MIN_PRICE + (TOP_PRICE - MIN_PRICE) * Math.pow(ratio, 0.75)
  return Math.min(MAX_PRICE, Math.max(MIN_PRICE, Math.round(raw)))
}
