# Pulse — mémoire du projet pour Claude Code

Ce fichier est lu automatiquement par Claude Code au démarrage.

## Le projet
**Pulse Code** (souvent abrégé « Pulse ») : site (et appli Android) pour apprendre le **live coding musical** : 15 leçons, 12 exercices corrigés,
catalogue de matériel, studio de jam. Tous les sons sont synthétisés en direct (Web Audio) ; ni sample, ni dépendance,
ni build. Langage inspiré de la mini-notation de TidalCycles / Strudel (voir `README.md`).
- `index.html` · `css/style.css` · `js/engine.js` (parseur, horloge, synthèse) · `js/content.js` (leçons, exercices,
  matériel, morceaux) · `js/app.js` (interface).
- Lancer : `python3 -m http.server 8000`. Android : `./android/build.sh` → `android/dist/pulse.apk`.
- Réglages, badges, glossaire : `localStorage` préfixe `pulse:` (`settings`, `stats`, `badges`…). Pont Android :
  `window.PulseAndroid` : transmission WAV par blocs `beginWav/appendWav/finishWav/abortWav`, sélecteur
  de morceaux `openProject/saveProject`, callback `PulseApp.onNativeProjectResult`, `setDarkBars`.
  L'appli appelle `PulseApp.pause()` quand elle passe en arrière-plan. Les règles pures de la WebView sont
  dans `NativePolicy.java` et la transaction WAV dans `WavExport.java`. Tests `bash tests/native/run.sh`,
  `node --test tests/engine.test.cjs` et `tests/native-browser.cjs` (pont simulé, pas un vrai Android).
  Ne jamais ouvrir de page externe dans la WebView injectant le pont ; seulement l'origine HTTPS locale et
  le JSON officiel de version. Les liens externes documentés restent dans le navigateur système.
- Animation du code : `Pulse.takeHits()` donne les sons programmés (heure audio + position du mot dans le code) ;
  `app.js` allume les mots (`span.w[data-o]`) et anime le 🎬 Mode scène du studio (`openStage`).
- Table de mixage : moteur `Pulse.setMix(i, {vol, mute, solo, pan, echo, reverb, tone})`, `setMaster({low, mid, high, comp})`,
  `meter(i)`, `getMix/loadMix/resetMix` (gardé dans `pulse:mix`) ; une tranche audio par numéro de piste, réverb fabriquée
  (pas de fichier son), limiteur de sécurité toujours actif. Boutons rapides : `KEY_CATS` / `KEY_LOOPS` dans `app.js`.
- Outils qui arrivent au fil des leçons (demande du propriétaire : pas tout dès la 1re leçon) : `TOOL_UNLOCK` dans
  `app.js` (leçon → outils débloqués), progression gardée dans `pulse:reach`. Réglage « Les outils du code » :
  « Au fil des leçons » (par défaut) ou « Tous tout de suite » (`settings.toolsMode = 'all'`, pratique pour fabriquer des sons).
- Icônes maison (pas d'émoticônes du téléphone) : `js/icons.js` dessine ~95 icônes SVG et remplace tout seul chaque émoji
  affiché (table `EMOJI`). Pour une nouvelle émoticône dans un texte, ajouter son dessin ; jamais d'émoji dans le code musical.
- Avatars maison : `js/avatars.js` (12 créatures musicales en SVG : Bip, Kassi, Boum…), `settings.avatar` = identifiant
  (`bip`…) ; les anciens avatars émoticônes sont convertis tout seuls (`PulseAvatars.fix`).
- Nouveautés et mises à jour (choix du propriétaire : fenêtre « Nouveautés » + recherche de mise à jour ; pas de
  téléchargement automatique du contenu) : `js/changelog.js` (1re entrée = version actuelle). `./android/build.sh`
  vérifie que la version est la même dans `changelog.js`, `apkbuild.py` et `build.gradle`, puis écrit `version.json`
  (racine du dépôt). L'appli installée sans Google Play lit ce fichier sur GitHub (1 fois/semaine au plus, réglable) et
  propose de télécharger `android/dist/pulse.apk` ; avec Google Play, c'est Google Play qui met à jour.
  À chaque nouvelle version : ajouter une entrée en tête de `changelog.js`, monter `versionCode`/`versionName`, reconstruire.
- Le propriétaire veut que tout reste compréhensible par un enfant de 10 ans : après une grosse nouveauté, faire tester par
  des agents IA qui jouent des enfants (débutant, impatient, musicien). Ce test est un repère de compréhension de base,
  pas une raison de tout infantiliser : un adulte doit aussi s'y retrouver. Garder les vrais mots (cycle, réverb…) mais
  les expliquer simplement (glossaire « mots magiques », petits noms sous les boutons).
- Public visé : **enfants dès 10 ans** (et adultes). Textes simples, cibles tactiles ≥ 44 px, pas de pub, aucune donnée collectée.
- Nom de l'appli : **Pulse Code**, identifiant Android `io.github.grecdel.pulsecode` (choix du propriétaire, définitif
  dès la 1re publication). Clé de test hors du dépôt (`~/.config/pulse-code/debug.p12`) ; jamais de `.p12` dans git.
- Google Play : `.aab` fabriqué par GitHub Actions (`android/play/`) ; guide dans `docs/monetisation-publication.md`.
  Garder `versionCode`/`versionName` identiques dans `android/tools/apkbuild.py` et `android/play/build.gradle`.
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

### Import et export du studio
Un .pulse UTF-8 altéré peut rester syntaxiquement valide après remplacement silencieux dans un commentaire. Refuser avant confirmation par décodage strict, conserver brouillon et pistes. À 768 px, faire défiler le bouton d’export hors de la barre fixe avant un vrai clic. Rejouer `bash tests/gate.sh` (préparation dans docs/p0-pulse.md). SAF et WebView restent à vérifier sur appareil.

### Reprise P1
Le minuteur de tempo pouvait rejouer après pause. Invalider les lectures différées à la pause et à l’arrêt. Respecter un brouillon vide et signaler l’échec du stockage en gardant la saisie en mémoire. Rejouer tests/resume.cjs, voir docs/p1-pulse.md pour les signaux et limites. La construction Android isolée part de HEAD via android/tools/test-only.sh.

### Clavier et confirmations
Tab et Maj+Tab quittent l’éditeur sans écraser la sélection. Ctrl+] insère deux espaces. Une confirmation doit démarrer sur Annuler, conserver Tab dans la fenêtre et rendre le focus à la fermeture. Un retour de sélecteur ne doit pas reprendre le focus à un contrôle actif. Rejouer node tests/focus.cjs. Seule la dernière section simule le pont Android, sans preuve de TalkBack ou de SAF réel.
