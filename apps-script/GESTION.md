# Installer l'espace de gestion DJ Louise (15 minutes, gratuit)

L'espace de gestion est une page privée : seule Louise peut l'ouvrir, avec son compte Google **louisebooking975@gmail.com**.
On l'ajoute au script de réservation qui existe déjà, pour qu'il voie les mêmes demandes.

> À faire sur le **Mac**, dans **Safari**, connecté au compte Google de Louise (et seulement celui-là, sinon Google affiche une erreur).

## 1. Ouvrir le script existant
1. Allez sur **https://script.google.com**.
2. Cliquez sur le projet **Projet sans titre** (c'est le script de réservation : on y voit `function doPost` et `LOUISE_EMAIL`).

## 2. Mettre à jour le fichier `Code.gs`
1. À gauche, cliquez sur **Code.gs**.
2. Cliquez dans le texte, faites **Cmd + A** (tout sélectionner) puis **Supprimer**.
3. Collez le nouveau contenu de `Code.gs` (bouton « copier » sur la page GitHub du fichier).

## 3. Ajouter le fichier `Gestion` (script)
1. À gauche, à côté de **Fichiers**, cliquez sur **+** puis **Script**.
2. Tapez le nom **Gestion** (sans rien d'autre) puis Entrée.
3. Effacez le petit texte qui apparaît, puis collez le contenu de `Gestion.gs`.

## 4. Ajouter le fichier `GestionPage` (HTML)
1. Encore **+** à côté de **Fichiers**, puis **HTML**.
2. Tapez le nom **GestionPage** puis Entrée.
3. Effacez tout le texte, puis collez le contenu de `GestionPage.html`.
4. Cliquez sur l'icône **disquette** pour enregistrer.

## 5. Autoriser les mails (nouvelle permission)
1. En haut, dans la liste des fonctions, choisissez **autoriser**, puis **Exécuter**.
2. **Examiner les autorisations** → compte de Louise → **Paramètres avancés** → **Accéder à Projet sans titre (non sécurisé)** → **Autoriser**.
   (Google demande maintenant aussi de lire Gmail : c'est pour l'aperçu des mails.)

## 6. Créer le déploiement privé « Gestion »
1. En haut à droite : **Déployer** → **Nouveau déploiement**.
2. Roue dentée → **Application Web**.
3. Réglages :
   - Description : `Gestion`
   - Exécuter en tant que : **Moi**
   - Qui peut accéder : **Seulement moi** ⚠️ (très important)
4. **Déployer**, puis copiez l'**URL de l'application Web** et envoyez-la à Claude.
   (déjà fait : elle est branchée sur la page https://djlouise-official.github.io/gestion/

## 7. Mettre à jour la réservation (pour gérer le Linktree)
Ne rien changer au formulaire de réservation : cette étape fait seulement passer le site public sur la nouvelle version du script.
1. **Déployer** → **Gérer les déploiements**.
2. Cliquez sur le déploiement **Réservations** (celui « Tout le monde »), puis le **crayon**.
3. Version : **Nouvelle version** → **Déployer**. L'adresse ne change pas.

## 8. Sur l'iPhone de Louise
1. Dans **Safari**, connectez-vous à Google avec **louisebooking975@gmail.com** (par exemple sur gmail.com).
2. Ouvrez **https://djlouise-official.github.io/gestion/**
3. Bouton **Partager** → **Sur l'écran d'accueil** → **Ajouter**.
4. L'icône « Espace DJ » avec son logo apparaît. En la touchant : **Ouvrir mon espace**.

## Ce qu'il y a dedans
- **Dates** : les prochaines prestations, dans l'ordre, avec le lieu. Les dates passées disparaissent toutes seules. Bouton **+ Ajouter** pour une date réservée ailleurs (elle va aussi dans Google Agenda).
- **Demandes** : les demandes reçues par le site, avec **Accepter / Refuser** (même effet que les boutons du mail).
- Toucher une date ou une demande : toutes les infos du client, boutons Appeler / Écrire / Itinéraire, et des **notes privées**.
- **Agenda** : vue **semaine** (et mois), reliée à Google Agenda.
- **Mails** : les 20 derniers mails de la boîte de réception ; toucher un mail l'ouvre dans Gmail.
- **Réseaux** : icônes Instagram, TikTok, YouTube, SoundCloud, Facebook…, et la gestion des liens du Linktree.
