export const MIN_AGE = 18

/** Overí, že dátum narodenia (YYYY-MM-DD) je platný a vek je aspoň `minAge` rokov. */
export function isAdult(birthDate: unknown, minAge: number = MIN_AGE, now: Date = new Date()) {
  if (typeof birthDate !== 'string') return false
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate)
  if (!match) return false
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const parsed = new Date(Date.UTC(year, month - 1, day))
  const valid =
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  if (!valid || year < 1900) return false

  let age = now.getUTCFullYear() - year
  const beforeBirthday =
    now.getUTCMonth() + 1 < month || (now.getUTCMonth() + 1 === month && now.getUTCDate() < day)
  if (beforeBirthday) age -= 1
  return age >= minAge && parsed.getTime() <= now.getTime()
}
