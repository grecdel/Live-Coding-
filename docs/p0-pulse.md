# Pulse Code • point de reprise du 28 décembre 2026

Branche locale local/p0. Base ceaa831bdfa8a744467976094f2cfafb67689b7e, PR 1 71f8481b30e337c57ac2eeb655d3a7e549e632ce, PR 2 9416da22e3b7ece797b2bef84574ef02dbcff4ac, intégration d2afcbf60a1252d3a2ec18de6d5872101b79963a. Aucun push. android.yml fabrique et charge des artefacts sur push de chemins concernés, toute branche comprise. Ne pas déclencher.

## Contrat et frontières

- index.html#studio → js/app.js (brouillon localStorage, sélection et confirmation) → js/engine.js (seule grammaire bornée, validation, horloge Web Audio et PCM). js/content.js porte le contenu. Aucun code de morceau exécuté en JavaScript. Un rejet conserve génération des pistes, code et tempo. Le fichier pulse-code v1 UTF-8 est limité à 100 000 octets avant décodage. Ouvrir coupe le son après confirmation sans démarrage automatique.
- MainActivity sert les actifs locaux autorisés par NativePolicy, délègue les liens externes et ouvre le sélecteur SAF. Une réponse de fichier doit correspondre à la demande en cours. WavExport contrôle en-tête PCM16 stéréo, offset et taille des blocs de 192 Kio maximum. Publication après fermeture complète, abandon sur erreur.
- tests/gate.sh enchaîne syntaxe, Node, JVM, Chromium et relecture JVM de chaque WAV dans un répertoire neuf. npm ci --prefix tests --ignore-scripts --no-audit --no-fund puis tests/node_modules/.bin/playwright install chromium --only-shell ou définir CHROMIUM_PATH vers un binaire compatible. Lancer bash tests/gate.sh. Le workflow pulse-tests.yml prévoit Node 22 et Java 17, non exécuté sur GitHub.

## Preuves locales

Node 24.24.0, OpenJDK 21, Playwright 1.62.1 Apache-2.0 verrouillé. CDN Playwright HTTP 403, Chromium Debian headless-shell et common 156.0.8078.159-1~deb13u1 extraits localement, licence principale BSD-3-Clause. Le script inventory.py du skill était inaccessible. Inventaire de substitution via git ls-files et tailles des 52 fichiers de la pile initiale.

1. Rouge avant correction, fichier JSON valide sauf 0xff dans un commentaire, une confirmation proposée au lieu de zéro. Vert avec TextDecoder fatal, témoin positif « été ☀ » conservé jusqu’au téléchargement et rechargement. À 768 px la barre fixe interceptait le clic. Marge de défilement et recentrage dans le test, clic sans forçage.
2. Sortie 0, 10 tests Node dont 500 entrées reproductibles, 151 assertions JVM. Chromium 360×800, 768×1024, 1440×900, 33 changements de route par format, zéro erreur ou requête externe observée, pic après arrêt mesuré à zéro. Capture 360 inspectée. Pont simulé 390×844, annulation, réponse périmée, échec de bloc, erreur de sauvegarde et délégation externe.
3. WAV téléchargé 147500 octets, pont simulé 245804 octets en 2 blocs. Python wave confirme 44100 Hz stéréo 16 bits, pics absolus 3300 et 3493. 154 assertions JVM par fichier avec comparaison octet par octet. Aucune écoute ni mesure de latence matérielle.
4. APK test seulement, clé jetable, signature v2 vérifiée, 11 actifs identiques et classes du pont présentes dans le DEX. SHA-256 22cffce77abfea1e0e4d96a113dde6d400b40e5ac33ee03dc0c0948651ac0bbf. Copie sœur pulse-apk, lanceur javac remplacé par le module compilateur et --release 8 indisponible remplacé par -source 8 -target 8 uniquement dans cette copie. L’APK suivi par Git reste celui de référence. Ne jamais désinstaller une installation utilisateur pour tester.

## Étape suivante et dossier Play

Sur appareil ou émulateur vierge, installer uniquement pulse-proof/pulse-test-only.apk, ouvrir Studio hors ligne, jouer, importer via SAF un fichier valide, annuler puis confirmer. Répéter avec UTF-8 erroné, dépassement de taille, rotation et retour arrière. Vérifier export, relecture après redémarrage, interruption de MediaStore et partage du dernier WAV complet. Aucun adb, SDK installé ni /dev/kvm ici. Capturer séparément écoute, latence, gigue et décrochages.

io.github.grecdel.pulsecode 1.2.0 (3), min 24, cible 36. Manifeste INTERNET, allowBackup activé. Vérifier sauvegarde système, récupération version, liens externes et différences boutique/APK avant de renseigner Sécurité des données. Consulter les déclarations Play réelles et la confidentialité avant toute conclusion sur l’audience. Fiche Google android/skills play/play-policy-insights/SKILL.md vérifiée, blob ae853cc9ec9e0a5cca02ccc607bf0c49e9179d6a. Audit complet non exécuté. Prévoir Gradle 8.14.3, AGP 8.13.0 et SDK 36 isolés puis AAB d’essai, validation bundletool et installation de ses splits. Pas de release, signature de production, changement d’audience ou publication.

## Suite proposée, sans changement de direction artistique

Douze axes à vérifier séparément — grammaire, SAF, confinement WebView, WAV, latence, gigue et décrochages, mixeur et limiteur, pause et rotation, sauvegardes, pédagogie 15 leçons et 12 défis, accessibilité tactile, hors ligne.

Douze pistes visuelles à tester sur la scène existante — halos Néon, dégradé Arc-en-ciel, pulsation du logo SVG, oscilloscope, spectre, anneau de mesure, surbrillance du pas, curseur de lecture, repère de subdivision, témoin de crête, fondu de piste, retour tactile lumineux. Garder le texte lisible, prévoir mouvement réduit et mesurer le coût audio avant activation. Aucune de ces pistes ajoutée au P0.
