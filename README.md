# Pulse Code — apprendre le live coding

Un site pour apprendre le **live coding musical**, c'est-à-dire faire de la musique en écrivant du code en direct.

- **Apprendre** : 15 leçons interactives, du premier son jusqu'à la construction d'une performance, sur 3 niveaux (débutant, intermédiaire, avancé). Chaque exemple se joue et se modifie directement dans la page.
- **Exercices** : 12 défis corrigés automatiquement. Le site analyse ce que joue ton code, puis propose un indice ou la solution.
- **Matériel** : 4 setups complets (du bricolage à ~60 € au studio pro) et un catalogue de 31 équipements, filtrable par niveau, catégorie et budget.
- **Studio** : un espace de jam libre avec des morceaux d'exemple, un aide-mémoire, un curseur de vitesse et l'**enregistrement en fichier .wav**.
- **Code vivant** : chaque mot du code s'allume au moment où son son joue, et le **🎬 Mode scène** du studio met le code en grand avec des images qui bougent avec la musique : style « Néon » (écran de science-fiction noir, code en couleurs vives, boule d’énergie et rouleaux de notes aux couleurs des pistes, inspiré des vidéos de Switch Angel) ou « Arc-en-ciel ».
- **Badges** : 15 récompenses à débloquer (premier son, premier défi, chasseur de bugs…).
- **Table de mixage** (🎚️, dans le Studio et le Mode scène) : pour chaque piste volume avec vumètre, muet, solo, gauche/droite, écho, réverb et filtre ; sortie générale avec égaliseur graves/médiums/aigus et compresseur. Le mixage s'entend aussi dans les .wav enregistrés. Un limiteur toujours allumé protège les oreilles.
- **Écrire sans clavier** : sous le code, des boutons rapides rangés en onglets (symboles, sons, notes, effets, lignes, 🔁 15 boucles toutes prêtes, et « bouger » : curseur, annuler/refaire, copier ou effacer une ligne), plus une loupe 🔍 pour grossir le code.
- **Pensé pour les enfants dès 10 ans** : barre d'onglets en bas sur téléphone, touches magiques pour taper les symboles, messages d'erreur en français simple avec un bouton « Corriger pour moi », mots difficiles expliqués d'un toucher.
- **Réglages** (⚙️) : thème clair, sombre ou automatique, grand texte, volume, avatar et surnom.

Tous les sons sont synthétisés en direct avec Web Audio. Il n'y a ni sample, ni dépendance, ni étape de build. La progression est enregistrée dans le navigateur.

## Lancer le site

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

On peut aussi ouvrir `index.html` directement dans le navigateur, ou le publier tel quel sur GitHub Pages.

## Le langage

Il s'inspire de la mini-notation de [TidalCycles](https://tidalcycles.org) et [Strudel](https://strudel.cc) :

```js
bpm(124)
s("bd*4")                                   // batterie
s("~ cp ~ cp").delay(0.3)
s("hh*8").gain("0.4 0.15")                  // paramètre en motif
note("<c2 ab1 bb1 g1>*8").wave("saw").cutoff(600).resonance(6)
note("0 2 4 <3 5>").scale("c4:minor").wave("tri")
```

| Syntaxe | Effet |
|---|---|
| `~` | silence |
| `[a b]` | regroupe des sons dans une seule case |
| `a*4` | répète le son dans sa case |
| `a!3` | recopie le son 3 fois |
| `a@3` | étire la durée |
| `<a b>` | alterne à chaque cycle |
| `[a,b,c]` | superpose les sons (accord, polyrythme) |

## Structure

```
index.html        page unique (navigation par #ancre)
css/style.css     styles
js/engine.js      moteur : parseur de mini-notation, horloge, synthèse
js/content.js     leçons, exercices, matériel, morceaux d'exemple
js/app.js         interface : éditeurs, visualisation, pages
```

Pour ajouter une leçon, un exercice ou un équipement, il suffit de modifier `js/content.js`.

## Application Android

Le fichier **`android/dist/pulse.apk`** est prêt à installer. C'est le site complet, embarqué dans l'application : il fonctionne hors-ligne, la progression est sauvegardée et les liens externes s'ouvrent dans le navigateur.

**Installation sur le téléphone** : copier l'APK sur le téléphone, l'ouvrir, puis autoriser « Installer des applications inconnues » quand Android le demande. Android 7.0 ou plus récent est requis.

**Reconstruire l'APK après une modification du site** :

```bash
./android/build.sh        # Java 17+, Python 3 et curl suffisent
```

Le SDK Android n'est pas nécessaire. Le script télécharge les outils depuis Maven Central (le framework Android 14, `dx` et `apksig`), et `android/tools/apkbuild.py` encode lui-même le manifeste binaire et la table de ressources. L'appli cible Android 16 (API 36) et gère l'affichage « bord à bord ».

**Google Play** : le Play Store demande un fichier `.aab`. Il est fabriqué automatiquement par GitHub Actions (`.github/workflows/android.yml`, projet Gradle dans `android/play/`) à chaque modification : onglet *Actions* → « Appli Android » → *Artifacts*. Il est signé seulement si les secrets `PULSE_UPLOAD_KEYSTORE_B64`, `PULSE_UPLOAD_STOREPASS`, `PULSE_UPLOAD_KEYALIAS` (et `PULSE_UPLOAD_KEYPASS`) existent. Voir **`docs/monetisation-publication.md`** pour toutes les étapes de publication et les pistes pour gagner de l'argent.

**Signature** : aucune clé n'est rangée dans le dépôt. Sur un ordinateur, `build.sh` crée la première fois une clé de test dans `~/.config/pulse-code/debug.p12` et la réutilise ensuite (les nouvelles versions s'installent alors par-dessus les anciennes). Une autre clé peut être donnée via `PULSE_KEYSTORE`, `PULSE_STOREPASS` et `PULSE_KEYALIAS`. Sur GitHub, l'APK est signé avec la clé d'envoi si les secrets existent, sinon avec une clé jetable.

**Nom** : l'appli s'appelle **Pulse Code** ; son identifiant Android (définitif une fois sur Google Play) est `io.github.grecdel.pulsecode`.

## Outils progressifs et icônes maison
- Les boutons de l'éditeur (sons, signes, notes, boucles, table de mixage, mode scène…) apparaissent au fil des leçons
  (`TOOL_UNLOCK` dans `js/app.js`). Réglages → « Les outils du code » → « Tous tout de suite » les donne tous d'un coup.
- `js/icons.js` : icônes SVG dessinées pour Pulse, qui remplacent automatiquement les émoticônes du téléphone.
