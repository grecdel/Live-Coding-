# Pulse École · Test — P1.2 du 28 décembre 2026

Le candidat scellé P1 reste à 2cb1264190559db749d755f51cb785e5133d37af. Correctif du parcours 8f7c4ba. Paquet d’essai issu de 9046e794797ce1fb06acef0cc5618890f9139caa. Le dernier commit ajoute ce relevé.

## Parcours et résultats

Sur Chromium 156.0.8078.159 avec Playwright 1.62.1, le test tests/course.cjs ouvre index.html#apprendre/intro, active Jouer puis Stop, insère un son au toucher à la deuxième leçon et suit Suivante jusqu’aux défis. Deux parcours en 360 × 800 et 800 × 360, préférence de mouvement réduit, aucune ressource distante autorisée. Chaque parcours contrôle le titre des 15 leçons, la validité syntaxique des 34 exemples, le nom accessible des champs et l’absence de débordement horizontal de page. La dernière leçon ne contient pas d’éditeur. Pas de validation humaine de la compréhension.

Les 12 défis reçoivent chacun un essai incorrect et la solution existante avec Ctrl+Entrée. L’indice du premier est ouvert. Le premier défi est ensuite revisité, le dernier est réussi avant les autres. Les 56 visites incluent ces deux revisites. Les résultats persistent dans le stockage de test. Le clavier tactile testé est celui de Pulse dans Chromium.

Sur P1, six contrôles échouaient par orientation. Une réponse modifiée gardait le succès précédent. Le douzième défi seul annonçait une victoire générale et le vrai dernier succès hors ordre ne l’annonçait pas. La liste des défis effectivement résolus détermine désormais le bilan et le lien vers un défi restant. Le message de son inconnu était masqué sous le clavier de Pulse. Il apparaît maintenant entre les barres fixes. Le défilement fluide et les confettis immobiles sont désactivés en mouvement réduit. Les animations normales restent disponibles.

Les 12 échecs sont corrigés sur le code source et dans les actifs extraits du nouvel APK. 10 tests Node et 154 assertions JVM avec le WAV de référence de P1. Aucune modification des contenus, du moteur, du pont natif ou des transactions de fichier. Aucun nouvel audit audio.

## Installation et limites

Réservé aux essais autorisés. Paquet io.github.grecdel.pulsecode.schooltest, écran de lancement Pulse École · Test, version 1.2.0 (3), minimum 24, cible 36. Le manifeste temporaire utilise le nom Java complet de MainActivity. Seule permission déclarée INTERNET. Signatures APK v2 et v3 jetables. Le même script test-only.sh produit un AAB local validé avec bundletool puis son APK universel. DEX et 11 actifs comparés octet par octet. Contrôles négatifs de l’identité P1 et d’une permission inattendue. Ne pas remplacer l’ancienne application. Les données des deux identités sont distinctes. Aucune clé de production ou publication.

APK SHA-256 aabeba770b63cdcf25a5c4b14d71c46d6c349c0f5f24095508d452f929b7f70e
AAB privé local SHA-256 301e80b22593d2af07ec3e8832dba47201ba913a3463e953c0af99a8e4643138

Prochaine vérification sur émulateur vierge API 36, ouvrir Pulse École · Test hors ligne. Vérifier les noms des deux applications si P1 est présent, le clavier Android et TalkBack, l’erreur de son avec clavier ouvert et rotation, puis la progression hors ordre. Refaire ensuite sur API 24. Installation, cohabitation effective, écoute, clavier système, rotation d’activité et SAF non vérifiés. Les captures proviennent du navigateur.
