/**
 * Skracuje celé meno na tvar "J. Novák": prvé meno sa nahradí iniciálou s bodkou,
 * zvyšok (priezvisko, prípadné ďalšie mená) ostáva nezmenený.
 * Už skrátené mená a jednoslovné mená sa nemenia (funkcia je idempotentná).
 */
export function abbreviateName(fullName: string | null | undefined): string {
  const name = (fullName ?? '').replace(/\s+/g, ' ').trim()
  if (!name) return ''
  const [first, ...rest] = name.split(' ')
  if (rest.length === 0) return name
  if (/^\p{L}\.$/u.test(first)) return name
  const initial = Array.from(first)[0]?.toLocaleUpperCase('sk')
  if (!initial || !/\p{L}/u.test(initial)) return name
  return `${initial}. ${rest.join(' ')}`
}
