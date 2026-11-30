import { VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '1.7.1:4',
  releaseNotes: {
    en_US:
      'Lightning addresses and Nostr zaps now work with the Core Lightning backend.',
    es_ES:
      'Las direcciones Lightning y los zaps de Nostr ahora funcionan con el backend Core Lightning.',
    de_DE:
      'Lightning-Adressen und Nostr-Zaps funktionieren jetzt mit dem Core-Lightning-Backend.',
    pl_PL:
      'Adresy Lightning i zapy Nostr działają teraz z backendem Core Lightning.',
    fr_FR:
      'Les adresses Lightning et les zaps Nostr fonctionnent désormais avec le backend Core Lightning.',
  },
  migrations: {},
})
