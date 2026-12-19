<div align="center">

<img src="android/res/icon.png" width="96" alt="">

# Pulse Code

**Fais de la musique avec du code !**
Apprendre le *live coding* musical dès 10 ans : des leçons à écouter, des défis corrigés tout de suite, un studio pour jouer librement.

Site web · Appli Android · Gratuit · Sans pub · Aucune donnée collectée · Marche sans internet

[**Télécharger l'appli Android (.apk)**](https://github.com/grecdel/Live-Coding-/raw/main/android/dist/pulse.apk) · version 1.2.0

<img src="docs/captures/accueil.png" width="230" alt="Accueil de Pulse Code"> <img src="docs/captures/lecon.png" width="230" alt="Une leçon avec l'encadré Nouveau"> <img src="docs/captures/scene.png" width="230" alt="Le Mode scène, code en grand et images qui dansent">

</div>

## C'est quoi, le live coding ?

On écrit quelques mots, on appuie sur Jouer… et l'ordinateur joue de la batterie, des notes, des accords. On change le code pendant que ça joue, et la musique change sans s'arrêter. Des artistes le font en concert, devant le public.

```js
bpm(124)
s("bd*4")                          // une grosse caisse à chaque temps
s("~ cp ~ cp").delay(0.3)          // un clap avec de l'écho
note("c3 e3 g3 <a3 b3>").wave("tri")
```

## Ce qu'on trouve dans Pulse Code

| | |
|---|---|
| **15 leçons** | Du tout premier son à une vraie performance, sur 3 niveaux. Chaque exemple se joue et se modifie dans la page. |
| **12 défis** | Corrigés automatiquement : Pulse écoute ce que joue ton code, donne un indice ou la solution. |
| **Studio** | Jouer librement : morceaux d'exemple, réglage de la vitesse, enregistrement en fichier `.wav` et bouton « Envoyer à quelqu'un ». |
| **Table de mixage** | Pour chaque piste : volume, muet, solo, gauche/droite, écho, réverb, filtre. Égaliseur et compresseur pour tout le morceau. Un limiteur protège les oreilles. |
| **Mode scène** | Le code en grand, chaque mot s'allume quand son son joue, avec des images qui bougent avec la musique (styles Néon et Arc-en-ciel). |
| **Écrire sans clavier** | Sur téléphone, des boutons rapides écrivent pour toi : sons, notes (do, ré, mi…), signes, effets, lignes, 15 boucles toutes prêtes. |
| **Outils au fil des leçons** | Chaque nouvel outil arrive avec la leçon qui l'explique, annoncé par un encadré « Nouveau ! ». Les pressés peuvent tout débloquer dans les Réglages. |
| **15 badges** | Premier son, premier défi, chasseur de bugs… |
| **12 avatars maison** | Bip l'enceinte, Kassi la cassette, Boum la grosse caisse… Toutes les icônes sont dessinées pour Pulse. |
| **Choisir son matériel** | 4 installations complètes (du bricolage à ~60 € au studio pro) et 31 équipements à filtrer par niveau et budget. |

<div align="center">
<img src="docs/captures/studio.png" width="230" alt="Le Studio et ses boutons rapides"> <img src="docs/captures/mixage.png" width="230" alt="La table de mixage"> <img src="docs/captures/avatars.png" width="230" alt="Les 12 avatars Pulse">
</div>

## Pensé pour les enfants… et les adultes

- Textes simples, vrais mots de musique expliqués d'un toucher (« mots magiques » : cycle, réverb, octave…).
- Messages d'erreur en français simple, avec un bouton **« Corriger pour moi »**.
- Grandes cibles tactiles, thème clair ou sombre, grand texte.
- Testé à chaque grosse nouveauté par des testeurs IA qui jouent des enfants de 10 ans (débutant, impatient, musicienne).

## Vie privée

Pas de compte, pas de publicité, pas de traceur. La progression, les badges et le surnom restent sur l'appareil. Tous les sons sont fabriqués en direct par l'appareil (Web Audio) : rien n'est téléchargé pendant qu'on joue.
Seule exception, facultative : l'appli Android installée sans Google Play regarde au plus une fois par semaine s'il existe une nouvelle version, en lisant le petit fichier public [`version.json`](version.json). Elle n'envoie rien.

## Installer

**Sur téléphone Android (7.0 ou plus récent)** : télécharger [`pulse.apk`](https://github.com/grecdel/Live-Coding-/raw/main/android/dist/pulse.apk), l'ouvrir, puis autoriser « Installer des applications inconnues » quand Android le demande. Ensuite, l'appli prévient toute seule quand une nouvelle version existe.

**Sur ordinateur** :

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

On peut aussi publier le dossier tel quel sur n'importe quel hébergement de pages web (GitHub Pages par exemple) : il n'y a ni dépendance ni étape de fabrication.

---

## Pour les développeurs

### Le langage

Inspiré de la mini-notation de [TidalCycles](https://tidalcycles.org) et [Strudel](https://strudel.cc) :

| Syntaxe | Effet |
|---|---|
| `~` | silence |
| `[a b]` | regroupe des sons dans une seule case |
| `a*4` | répète le son dans sa case |
| `a!3` | recopie le son 3 fois |
| `a@3` | étire la durée |
| `<a b>` | alterne à chaque cycle |
| `[a,b,c]` | superpose les sons (accord, polyrythme) |

Effets : `.fast()`, `.slow()`, `.gain()`, `.delay()`, `.pan()`, `.wave()`, `.cutoff()`, `.resonance()`, `.speed()`, `.transpose()`, `.scale()`, `.attack()`, `.release()`…

### Structure

```
index.html          page unique (navigation par #ancre)
css/style.css       styles (thèmes clair et sombre)
js/engine.js        moteur : parseur de mini-notation, horloge, synthèse, table de mixage, enregistrement
js/content.js       leçons, exercices, matériel, morceaux d'exemple, glossaire
js/icons.js         ~95 icônes SVG maison (remplacent automatiquement les émoticônes affichées)
js/avatars.js       les 12 avatars
js/changelog.js     journal des nouveautés (la 1re entrée = version actuelle)
js/app.js           interface : éditeurs, boutons rapides, outils progressifs, pages
version.json        dernière version publiée (fabriqué par android/build.sh)
android/            appli Android (site embarqué dans une WebView)
docs/               guide de publication et captures
```

Pour ajouter une leçon, un exercice ou un équipement : modifier `js/content.js`. Les outils débloqués par chaque leçon sont dans `TOOL_UNLOCK` (`js/app.js`).

### Appli Android

```bash
./android/build.sh        # Java 17+, Python 3 et curl suffisent → android/dist/pulse.apk
```

- Le SDK Android n'est pas nécessaire : le script télécharge les outils depuis Maven Central, et `android/tools/apkbuild.py` fabrique lui-même le manifeste et la table de ressources. L'appli cible Android 16 (API 36).
- **Nouvelle version** : ajouter une entrée en tête de `js/changelog.js`, monter `versionCode`/`versionName` dans `android/tools/apkbuild.py` et `android/play/build.gradle`, puis lancer `build.sh`. Il vérifie que les numéros sont partout les mêmes et met à jour `version.json`.
- **Google Play** : le fichier `.aab` est fabriqué par GitHub Actions (`.github/workflows/android.yml`, projet Gradle dans `android/play/`). Il est signé si les secrets `PULSE_UPLOAD_KEYSTORE_B64`, `PULSE_UPLOAD_STOREPASS`, `PULSE_UPLOAD_KEYALIAS` (et `PULSE_UPLOAD_KEYPASS`) existent. Toutes les étapes sont dans [`docs/monetisation-publication.md`](docs/monetisation-publication.md).
- **Signature** : aucune clé dans le dépôt. `build.sh` crée une clé de test dans `~/.config/pulse-code/debug.p12` et la réutilise (une autre clé peut être donnée via `PULSE_KEYSTORE`, `PULSE_STOREPASS`, `PULSE_KEYALIAS`). Les nouvelles versions ne s'installent par-dessus les anciennes qu'avec la même clé.
- Identifiant Android : `io.github.grecdel.pulsecode`.

## Merci

Pulse Code s'inspire de [Strudel](https://strudel.cc), [TidalCycles](https://tidalcycles.org) et de la communauté [TOPLAP](https://toplap.org).
