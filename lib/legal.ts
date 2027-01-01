/**
 * Údaje o prevádzkovateľovi. Pred spustením webu ich VŠETKY doplň (hodnoty v hranatých
 * zátvorkách) – zobrazujú sa v podmienkach, v zásadách ochrany osobných údajov a v pätičke.
 */
export const LEGAL = {
  siteName: 'Fantasy liga',
  operatorName: '[DOPLŇ: meno a priezvisko alebo obchodné meno prevádzkovateľa]',
  operatorAddress: '[DOPLŇ: adresa trvalého pobytu / sídla]',
  operatorId: '[DOPLŇ: IČO, ak ho máš; inak vymaž]',
  registry: '[DOPLŇ: register, v ktorom si zapísaný (napr. Živnostenský register OR SR), alebo vymaž]',
  contactEmail: '[DOPLŇ: kontaktný e-mail]',
  /** Verzia podmienok – ulož sa pri registrácii. Pri zmene podmienok ju zvýš. */
  termsVersion: '2026-12-31',
  lastUpdated: '31. decembra 2026',
  /** Minimálny vek používateľa. */
  minAge: 18,
  /** Dozorný orgán pre ochranu osobných údajov v SR. */
  dpa: {
    name: 'Úrad na ochranu osobných údajov Slovenskej republiky',
    address: 'Budova Merkury, Námestie 1. mája 18, 811 06 Bratislava',
    web: 'https://dataprotection.gov.sk',
  },
} as const
