# Candidat local P1 • 28 décembre 2026

P0 reste à 236becbe73cc93815c3d448b8b893d43757750c1. Branche local/p1, changement studio 8033b92, fabrication du candidat b1d9f16e5c1dbfc6a59312133ad3e732a07a44c6. Seule la documentation suit ce commit.

## Fabriquer et vérifier

Depuis une copie Git propre du candidat sur Linux x86_64 avec OpenJDK 21.0.13.1, Python 3, unzip et Git. Placer dans un répertoire privé les deux archives Android SDK sous licence Android SDK (plateforme 36 r2, build-tools 36.0.0) et bundletool 1.18.2 Apache-2.0. Sources utilisées ici, empreintes SHA-256 figées dans le script. Les deux archives SDK ont aussi été comparées aux sommes de repository2-3.xml.

- https://dl.google.com/android/repository/platform-36_r02.zip
- https://dl.google.com/android/repository/build-tools_r36_linux.zip
- https://github.com/google/bundletool/releases/download/1.18.2/bundletool-all-1.18.2.jar sous le nom bundletool.jar

Exécuter `bash android/tools/test-only.sh ../pulse-p1-tools ../pulse-p1-proof/nouveau`. Le dossier de sortie doit être neuf. Git archive prend HEAD. Le script extrait les outils dans un espace temporaire, compile directement avec le module jdk.compiler, -source 8 -target 8 et -bootclasspath android.jar API 36. Cette JVM sans lanceur javac ni ct.sym Java 8 refusait --release 8. Les avertissements restent visibles, notamment API obsolète et cible Java 8. Cette compilation ne contrôle pas la disponibilité de chaque API sur Android 24. D8 cible le minimum 24. AAPT2 lie le manifeste du projet Play avec les valeurs contrôlées contre Gradle et version.json. Cette voie isolée n’exécute ni Gradle release ni le script historique APK.

Une clé de test créée dans l’espace temporaire signe l’AAB et l’APK universel obtenu du même AAB. Elle est supprimée à la sortie. Deux constructions ont produit 17 entrées AAB et 16 entrées APK identiques hors META-INF. Les signatures et empreintes globales changent à chaque construction. Une mise à jour d'une installation signée autrement échouera. Utiliser uniquement un émulateur vierge, jamais de désinstallation de données existantes.

## Preuves

Répertoire frère pulse-p1-proof/candidate. Ne pas confondre avec android/dist/pulse.apk historique. Le certificat est autosigné CN=Pulse P1 TEST ONLY. Vérification stricte jarsigner avec la clé de test, bundletool validate, apksigner v2 et v3. Les 11 actifs et classes.dex correspondent à la construction. Identité contrôlée dans les deux sorties, io.github.grecdel.pulsecode 1.2.0 (3), min 24, cible 36, MainActivity. Deux mutations des rapports vers invalid.test rejetées séparément.

- pulse-test.aab SHA-256 bd4f17d925e07ec000e9fed21f4dd2e7d200d5419e8b0ea1985d681a8b6894a1
- pulse-test.apk SHA-256 a483eb89c47073fb5c3a0e5ed2c9b6be7726aaa4052761f329dcd4ab2df7fd4f

Rejouer avec Playwright 1.62.1, Chromium 156.0.8078.159 et CHROMIUM_PATH configuré. Extraire assets/www de l’APK puis lancer `PULSE_SITE=../pulse-p1-proof/candidate/assets/www node tests/resume.cjs`. Ressources servies localement dans Chromium. Portrait 390×844, paysage 844×390, hauteur réduite 390×425 avec saisie clavier, perte de focus du champ, appel de pause JS, rechargement et navigation. Ni clavier logiciel Android ni rotation d’activité réelle.

- Rouge P0, changement de tempo puis pause dans le délai de 120 ms, reprise parasite RMS 0,05685. Vert candidat, exercice à une note, pic 0,09832 et RMS 0,06756 en lecture, pic et RMS nuls après pause. 30 captures de l’analyseur espacées de 30 ms après 1,4 s de stabilisation pour le silence. Aucune écoute, aucune conclusion sur la latence acoustique.
- Rouge P0, brouillon vide remplacé, quota silencieux et saisie perdue après navigation. Vert candidat, vide préservé, alerte et secours mémoire puis retour au stockage. Un JSON illisible reste intact au montage. Le secours mémoire ne survit pas à la fermeture, exporter avant de quitter.
- Pont simulé et relecture JVM, 245804 octets en deux blocs, 154 assertions, aucun accès externe observé. Import invalide, annulation, callback périmé et abandon WAV testés.

## Suite

Pas d’émulateur installé, adb, /dev/kvm ou /dev/snd sur cette machine. Prochaine opération sur émulateur API 36 vierge autorisé, vérifier SHA256SUMS, installer pulse-test.apk puis ouvrir Studio hors ligne. Tester le vrai sélecteur SAF, retour annulé, fichier altéré, fichier valide, export et réouverture après rotation et mise en arrière-plan pendant le sélecteur. Vérifier absence de reprise après changement de tempo et pause, puis répéter sur API 24. Mesurer et écouter sur matériel autorisé. La distribution Play, le chemin Gradle de production et l’audit de politique complet restent ouverts. Aucune publication.
