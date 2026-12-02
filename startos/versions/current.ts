import { VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '1.7.1:5',
  releaseNotes: {
    en_US:
      'Create the LNbits super user with the new Create Super User action, which shows its username and password. With LND, LNbits now starts once LND is reachable.',
    es_ES:
      'Cree el super usuario de LNbits con la nueva acción Crear Super Usuario, que muestra su nombre de usuario y contraseña. Con LND, LNbits ahora se inicia cuando LND es accesible.',
    de_DE:
      'Erstellen Sie den LNbits-Super-User mit der neuen Aktion Super-User erstellen, die Benutzername und Passwort anzeigt. Mit LND startet LNbits jetzt, sobald LND erreichbar ist.',
    pl_PL:
      'Utwórz super użytkownika LNbits nową akcją Utwórz Super Użytkownika, która pokazuje jego nazwę użytkownika i hasło. Z LND LNbits uruchamia się teraz, gdy LND jest osiągalny.',
    fr_FR:
      "Créez le super utilisateur de LNbits avec la nouvelle action Créer le Super Utilisateur, qui affiche son nom d'utilisateur et son mot de passe. Avec LND, LNbits démarre désormais dès que LND est joignable.",
  },
  migrations: {},
})
