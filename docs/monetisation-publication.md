# Pulse : gagner de l'argent et publier sur Google Play

Guide écrit le 18 décembre 2026. Les règles de Google changent souvent : relire les pages officielles
(Play Console → « Règles ») juste avant de publier. Les points marqués **⚠️ à vérifier** n'ont pas pu être
confirmés sur les pages de Google elles-mêmes.

---

## 1. En résumé

| Question | Réponse courte |
|---|---|
| Combien ça coûte de publier ? | **25 $ une seule fois** pour le compte développeur Google Play. |
| Combien de temps avant d'être en ligne ? | **Au moins 3 semaines** : 14 jours de test obligatoires avec 12 testeurs, puis l'examen par Google. |
| Comment gagner de l'argent ? | Pulse gratuit + un **« Pass Pulse » payé une seule fois** (pas d'abonnement, pas de pub). |
| Prix conseillé | **4,99 €** le Pass (ou 2,99 € au lancement). |
| Combien Google prend ? | Entre **10 % et 15 %** pour un petit développeur (voir § 4). |
| Faut-il une entreprise ? | Pour toucher l'argent, très probablement **un statut de micro-entrepreneur** (SIRET). Demander à un comptable. |

---

## 2. Pourquoi « gratuit + Pass » et pas de publicité

Pulse est pensé pour les enfants. Sur Google Play, une appli qui vise les enfants suit le **programme
« Familles »**, avec des règles strictes :

- **Publicité** : seulement avec des régies certifiées par Google pour les enfants, sans pistage.
  Ça rapporte très peu (quelques centimes par joueur) et ça gâche l'appli. **Déconseillé.**
- **Abonnement** : les parents n'aiment pas payer chaque mois pour une petite appli. Les grosses applis
  (Simply Piano ~120 $/an, Yousician ~15 $/mois, codeSpark ~90 $/an) ont des centaines de leçons. Pulse
  n'en a pas encore assez pour justifier un abonnement.
- **Paiement unique** : le plus simple et le plus honnête. Les parents payent une fois, l'enfant garde tout.

### Ce qui reste gratuit / ce que débloque le Pass (proposition)

| Gratuit pour toujours | Avec le Pass Pulse (4,99 €) |
|---|---|
| Les 5 premières leçons (niveau Débutant) | Les 10 autres leçons (Intermédiaire et Avancé) |
| Les 4 premiers défis | Les 8 autres défis |
| Le studio, avec 3 morceaux d'exemple | Tous les morceaux d'exemple |
| Les badges des leçons gratuites | Tous les badges |
| — | **Enregistrer ses morceaux en fichier .wav** |

> Ce découpage n'est **pas encore programmé** dans l'appli : c'est une proposition à valider. Il faudra
> brancher le système de paiement de Google (« Play Billing ») ; c'est obligatoire pour vendre un
> déblocage dans une appli Android.

### Autres sources de revenus possibles

1. **Licence écoles / ateliers** : vendre directement aux écoles, médiathèques, centres de loisirs
   (ex. 49 € par établissement et par an, ou un atelier animé). C'est souvent ce qui rapporte le plus pour
   une appli éducative, et ça se passe **hors** de Google Play (facture classique).
2. **Dons sur le site web** (pas dans l'appli Android : Google refuse en général les liens de don dans les
   applis pour enfants). Exemple : un bouton Ko-fi ou Liberapay sur la version site.
3. **Pas de liens d'affiliation** (liens vers des boutiques de matériel qui rapportent une commission) dans
   l'appli : Google les compte comme de la publicité. On peut en mettre **sur le site seulement**, et en le
   disant clairement. Aujourd'hui, la page Matériel n'a **aucun lien de vente**.

### Ordre de grandeur (estimation, pas une promesse)

Une petite appli éducative sans budget de publicité fait souvent **quelques centaines à quelques milliers
de téléchargements la première année**. Si 2 à 5 % des familles achètent le Pass à 4,99 € :
1 000 téléchargements → 20 à 50 Pass → **environ 85 à 215 € nets**. Les licences écoles peuvent changer
beaucoup ce chiffre.

---

## 3. Publier sur Google Play, étape par étape

### Étape 1 — Créer le compte développeur (1 à 7 jours)
- Sur play.google.com/console, avec un compte Google.
- Payer **25 $** (une fois).
- Google vérifie l'identité : pièce d'identité, adresse, numéro de téléphone. Le **nom et l'adresse
  peuvent être affichés publiquement** sur la fiche de l'appli si on vend quelque chose : un compte
  « organisation » (avec un SIRET) permet d'afficher l'entreprise plutôt que l'adresse perso.

### Étape 2 — Choisir le nom technique de l'appli (définitif !)
- Aujourd'hui l'appli s'appelle `com.pulse.livecoding` en interne. **Ce nom ne pourra plus jamais changer
  après la première publication.** Il vaut mieux un nom qui vous appartient, par exemple
  `io.github.grecdel.pulse`. À décider **avant** le premier envoi (je peux faire le changement).

### Étape 3 — La clé d'envoi (une fois)
- Google signe lui-même l'appli finale (« Play App Signing »). Nous, on signe seulement l'envoi avec une
  **clé d'envoi**.
- Cette clé ne doit **jamais** être dans le dépôt ni dans une conversation. Elle se crée sur votre PC
  (commande `keytool`, je peux vous guider pas à pas), puis se range dans les **secrets GitHub** du dépôt
  (Settings → Secrets and variables → Actions) sous ces noms :
  `PULSE_UPLOAD_KEYSTORE_B64`, `PULSE_UPLOAD_STOREPASS`, `PULSE_UPLOAD_KEYALIAS`, `PULSE_UPLOAD_KEYPASS`.
- Ensuite, à chaque modification, GitHub fabrique tout seul le fichier **`.aab`** signé (onglet *Actions*
  → dernier passage « Appli Android » → *Artifacts*).
- Garder une copie de la clé et de son mot de passe en lieu sûr (gestionnaire de mots de passe) : si on la
  perd, Google peut la remplacer, mais c'est long.

### Étape 4 — Remplir la fiche de l'appli
- **Nom** : Pulse — Live coding musical · **Description courte** (80 caractères) et longue.
- **Icône 512×512**, **image de présentation 1024×500**, **au moins 2 captures d'écran** de téléphone
  (je peux les fabriquer).
- **Catégorie** : Éducation.
- **Politique de confidentialité** : une adresse web obligatoire. La page « À propos » de Pulse sert
  déjà de politique ; il faut la mettre en ligne (ex. GitHub Pages, gratuit).

### Étape 5 — Les questionnaires de Google
- **Public cible** : cocher les tranches d'âge (ex. 9-12 ans et 13 ans et plus). Si on coche des âges
  de moins de 13 ans, l'appli entre dans le programme « Familles ».
- **Sécurité des données** : Pulse **ne collecte aucune donnée** et n'envoie rien sur internet
  (la progression reste dans le téléphone). Réponse : « aucune donnée collectée, aucune donnée partagée ».
- **Classification du contenu** (questionnaire IARC) : pas de violence, pas d'achats non surveillés →
  classement « tout public » attendu (PEGI 3).
- **Publicité** : « Non, mon appli ne contient pas de publicité ».
- **Accès à l'appli** : « Toutes les fonctionnalités sont disponibles sans compte ».

### Étape 6 — Le test fermé obligatoire (14 jours minimum)
- Les comptes personnels créés après novembre 2023 doivent faire tester l'appli par **au moins 12
  personnes, pendant 14 jours d'affilée**, avant de pouvoir la publier pour tout le monde.
- Les testeurs : famille, amis, collègues, un club de musique… Ils ont besoin d'un téléphone Android et
  d'une adresse Gmail. On leur envoie un lien d'inscription.
- Pendant ces 14 jours, noter leurs remarques : Google demande ensuite ce qui a été appris du test.

### Étape 7 — Demander la mise en production
- Google examine l'appli (de quelques heures à une semaine, souvent plus pour les applis enfants).
- Une fois acceptée, elle est visible sur Google Play.

---

## 4. Ce que Google prend sur les ventes

- **Règle classique** : 15 % sur le premier million de dollars de ventes par an, puis 30 %.
  Un petit développeur paie donc **15 %**.
- **⚠️ à vérifier** : depuis le 30 juin 2026, pour l'Europe, un nouveau barème annonce **10 %** sur le
  premier million, **+ 5 %** si on utilise le paiement de Google (donc 15 % au total avec Play Billing).
  À confirmer dans la Play Console au moment de l'inscription.
- Exemple : Pass à 4,99 € TTC → Google reverse la TVA à l'État (20 % en France, il s'en occupe) →
  il reste ~4,16 € → moins 15 % → **environ 3,50 € pour vous**.

## 5. Côté administratif (France) — à faire confirmer par un comptable
- Pour recevoir de l'argent régulièrement, il faut en principe **un statut** : la **micro-entreprise**
  est le plus simple (déclaration gratuite en ligne, SIRET).
- Google **gère la TVA** sur les ventes dans le Play Store.
- Les revenus sont à déclarer (chiffre d'affaires de la micro-entreprise).
- **RGPD / CNIL** : comme Pulse ne collecte aucune donnée, il n'y a rien de particulier à faire, à
  condition de **le rester** (pas de statistiques, pas de compte, pas de pub).

---

## 6. Le risque n° 1 : « appli qui n'est qu'un site web »

Google refuse parfois les applis qui se contentent d'afficher un site internet. Pulse a de bons
arguments :
- tout est **dans l'appli** et marche **sans internet** ;
- c'est **interactif** (on écrit du code, on fabrique des sons, on gagne des badges) ;
- elle a des **fonctions de téléphone** : enregistrement dans Téléchargements, couleur des barres
  accordée au thème, musique coupée quand on quitte l'appli, bouton retour.

Si Google refuse quand même, on peut ajouter d'autres fonctions propres au téléphone (widget, partage d'un
morceau vers une autre appli, notification « défi du jour »).

---

## 7. Ce qui est prêt / ce qui reste à faire

| | État |
|---|---|
| Appli compatible Android 16 (obligatoire depuis août 2026) | ✅ prête |
| Fichier `.aab` fabriqué automatiquement par GitHub | ✅ prêt (non signé tant que la clé d'envoi n'est pas dans les secrets) |
| Page de confidentialité | ✅ dans l'appli (page À propos) — ❌ reste à la mettre en ligne |
| Nom technique définitif de l'appli | ❌ à décider |
| Clé d'envoi + secrets GitHub | ❌ à créer par vous (je peux guider) |
| Compte Google Play (25 $) | ❌ à créer par vous |
| Pass Pulse (paiement Google Play Billing) | ❌ à programmer si vous choisissez ce modèle |
| Images de la fiche (icône 512, bannière, captures) | ❌ je peux les fabriquer |
| 12 testeurs pendant 14 jours | ❌ à recruter |
| Essai sur un vrai téléphone | ❌ pas pu être fait ici (pas de téléphone ni d'émulateur disponible) |
