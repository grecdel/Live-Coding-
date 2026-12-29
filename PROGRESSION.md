# Pulse Code · reprise au 29 décembre 2026

Lire AGENTS.md avant README.md et CLAUDE.md. Leurs anciennes consignes de fusion et les téléchargements historiques ne font pas autorité. Branche publique de reprise, sans nouvelle livraison. Les liens privés restent dans le fil Pulse Code et les archives du propriétaire.

## Quelle version ouvrir ?

- **Web testable** — instantané GitHub `9e77a6321692ef181d18b97ca34eaad1c89888fc`, source locale `883e8df6cc05c679463a3673d012fb53cb1eb751`. Site privé « Pulse Code · Référence privée », version 1. Les 11 actifs de la racine (index.html, js, css, fonts) correspondent au dépôt Sites vérifié le 28 décembre. Tab conserve la sélection et quitte l’éditeur, Ctrl+] indente, les confirmations rendent le focus. Aucun nouvel essai publié dans ce lot.
- **Android scellé** — instantané GitHub `5a631682c9df4e0cab9dda07acb06037bd97a66b`, sources de fabrication `9046e794797ce1fb06acef0cc5618890f9139caa`, relevé `17da4c9cf93af9fa4ad58234e095023ab4caa4e7`. Pulse École · Test 1.2.0 (3), io.github.grecdel.pulsecode.schooltest. Ne contient pas le correctif clavier web. Les 11 actifs extraits correspondent à 17da4c9. APK et preuves originaux conservés séparément, signature de test jetable, aucune clé fournie. Aucun essai Android réel établi. Conserver P1 installé et séparer les données Web, P1 et P1.2.
- **En attente** — aucun correctif supplémentaire trouvé dans les sources restaurées. Le défaut de quota des défis est reproduit en isolation et reste ouvert. Les tests de reprise Studio ne couvrent pas ce cas.

Les deux instantanés sont des commits de reprise sur la base publique `9416da22e3b7ece797b2bef84574ef02dbcff4ac`. Ils regroupent les changements locaux. Les SHA d’origine se retrouvent dans les bundles privés. Seuls les deux workflows ont été déplacés vers docs/workflows-inactifs pour éviter les builds automatiques, et le vieil APK android/dist/pulse.apk a été omis du dernier arbre. Les scripts Android, manifestes, tests et ressources sont conservés. Aucun SDK, node_modules ou média supplémentaire requis pour ouvrir le web.

## Reprendre dans un dossier neuf

```sh
git clone --branch handoff/latest https://github.com/grecdel/Live-Coding-.git pulse-reprise
cd pulse-reprise
git status -sb
git log -3 --oneline
sha256sum -c docs/source-883e8df.sha256
node --test tests/engine.test.cjs
python3 -m http.server 8000 --bind 127.0.0.1
```

Ouvrir http://127.0.0.1:8000/ dans un profil vierge, puis Défis et Studio. Tester Tab, Maj+Tab, Échap, import annulé et retour au brouillon. Ne pas connecter ce profil à des sauvegardes réelles.

Pour consulter P1.2 sans écraser la copie courante, utiliser `git worktree add --detach ../pulse-ecole 5a631682c9df4e0cab9dda07acb06037bd97a66b`. Consulter docs/p0-pulse.md, docs/p1-pulse.md et docs/p12-pulse.md. Aucun rebuild du scellé. Pour un **futur essai distinct autorisé**, Linux x86_64, JDK 21, Python 3, Git, unzip, SDK 36 et bundletool 1.18.2 contrôlés selon docs/p1-pulse.md, commande depuis la révision choisie `bash android/tools/test-only.sh ../outils ../sortie-neuve`. Cette commande utilise HEAD et une signature de test, elle ne reproduit pas la signature du binaire scellé.

## Preuves et limites

- 29 décembre, restauration hors ligne des bundles, git fsck --full et comparaison patch/arbre réussis. Node 24.24.0, 10 tests moteur réussis sur 883e8df, dont 79 exemples et boucles et 500 entrées déterministes. Manifeste SHA-256 des 60 fichiers communs au candidat web et à la reprise, hors workflows et APK.
- 28 décembre, contrôle clavier du site privé et 154 assertions JVM avec WAV synthétique. Les 24 contrôles du journal focus antérieur incluent un pont simulé. Aucun résultat d’écoute déduit du WAV. Chromium local incomplet lors de la reprise. Avec Java et les dépendances verrouillées déjà disponibles, lancer `bash tests/native/run.sh`, puis `CHROMIUM_PATH=/chemin/vers/chromium bash tests/gate.sh`. Sur copie isolée seulement, si nécessaire et autorisé, préparer Playwright par `npm ci --prefix tests --ignore-scripts --no-audit --no-fund`.
- SHA-256 APK P1.2 `aabeba770b63cdcf25a5c4b14d71c46d6c349c0f5f24095508d452f929b7f70e`, preuves P1.2 `717ce714a64d7d741e8cfd030d0d5b974b8b44478d30665918b94cfad42319ff`, archive focus `053d31e4a9b917f76cda770c7982dc42088318e2f6b500840c3b63e8e1f3fa59`. Ne jamais publier les liens d’accès.

## Suite

**P0** — simuler un quota plein dans un défi, modifier puis quitter et revenir. Exiger texte conservé en mémoire, avertissement accessible et reprise après libération du stockage. Tester également le brouillon vide et la progression.

**P1** — sur émulateur puis téléphone, vérifier TalkBack, clavier, rotation, SAF, interruptions, mixage et WAV. Sur Android 7–9, le message de destination WAV cite le paquet historique au lieu de schooltest.

**P2** — préserver la pédagogie, les scènes Néon/Arc-en-ciel, la synthèse locale et le mouvement réduit. Garder les compositions originales. Les méthodes et compétences de l’environnement de travail figurent dans AGENTS.md et ne sont pas des dépendances du clone.

## Provenance locale, du plus récent au plus ancien

Commit puis arbre Git avant mise à l’écart des workflows et de l’ancien binaire.

```
883e8df6cc05c679463a3673d012fb53cb1eb751 6bedeeb337c673b1e918a0d5d022f858f661d746
17da4c9cf93af9fa4ad58234e095023ab4caa4e7 e1126fbef205b08af21022ba68d602756abddf85
9046e794797ce1fb06acef0cc5618890f9139caa 440e00aff469ade3935fad24f5d60caaf7a1e3ea
8f7c4bab747c00231b90cdaf39c6d569dd03c740 20a16bc93975f88e0aa31be16ccc648f7bd12f8e
2cb1264190559db749d755f51cb785e5133d37af 26c25ce7f081abbea37bf971a5cf5a09b43cbbe1
b1d9f16e5c1dbfc6a59312133ad3e732a07a44c6 aaf04e319d664e4523aa313e5cd582edf7e48609
8033b92f189a081f4013c8b743df46e926512c80 c60182577120e15de61659c67a4483228cf162ba
236becbe73cc93815c3d448b8b893d43757750c1 d54f37c0b7edb618a5859fc6fc5142c8b0cc27b6
d2afcbf60a1252d3a2ec18de6d5872101b79963a e8992cc67fb01512b1e71d586be73f42cac837a4
```
