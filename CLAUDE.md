# Pulse — mémoire du projet pour Claude Code

Ce fichier est lu automatiquement par Claude Code au démarrage.

## Le projet
**Pulse** : site (et appli Android) pour apprendre le **live coding musical** : 15 leçons, 12 exercices corrigés,
catalogue de matériel, studio de jam. Tous les sons sont synthétisés en direct (Web Audio) ; ni sample, ni dépendance,
ni build. Langage inspiré de la mini-notation de TidalCycles / Strudel (voir `README.md`).
- `index.html` · `css/style.css` · `js/engine.js` (parseur, horloge, synthèse) · `js/content.js` (leçons, exercices,
  matériel, morceaux) · `js/app.js` (interface).
- Lancer : `python3 -m http.server 8000`. Android : `./android/build.sh` → `android/dist/pulse.apk`.
- Le propriétaire se sert aussi de Pulse pour fabriquer les sons de ses autres projets (Rembobine, et bientôt les cris
  et ambiances de Terminagotchi) : ne pas casser ce qui permet de créer et d'exporter des sons.

## Le propriétaire
- Répondre **toujours en français**, avec des mots simples, sans jargon.
- Il **ne programme pas** : il supervise. Expliquer ce qui a été fait et ce qu'il va voir, montrer des captures quand c'est visuel.
- PC sous **Linux Fedora** (navigateur Brave) et téléphone **Android** ; il lance souvent Claude Code depuis son téléphone.
- Une conversation (session) par projet.

## Règles de travail
- Branche principale : **`main`**. Une session qui travaille sur une autre branche intègre son travail dans `main`
  quand il est fini et vérifié, pour que la branche principale reste à jour.
- Auteur des commits : `grecdel <grecdel@users.noreply.github.com>`.
- **Aucun secret** (jeton, mot de passe, clé privée) dans le code, le dépôt, les journaux ou la conversation ;
  ne jamais demander au propriétaire de coller un secret dans la conversation.
- Vérifier soi-même (tests, captures) avant de dire qu'une chose marche ; dire franchement ce qui n'a pas pu être essayé.
- Mettre à jour ce fichier quand une décision du propriétaire change le projet.
