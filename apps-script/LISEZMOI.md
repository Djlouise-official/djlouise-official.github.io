# Installer le script de réservation (10 minutes, gratuit)

Ce script reçoit les demandes du site, envoie le mail Accepter / Refuser à Louise, écrit au client et ajoute l'événement dans son Google Agenda. Il tourne sur le compte Google de Louise, gratuitement.

> Faites-le de préférence sur un **ordinateur** : l'éditeur Google Apps Script marche mal sur téléphone.

## 1. Créer le script
1. Connectez-vous à Google avec **louisebooking975@gmail.com**.
2. Ouvrez **https://script.google.com** puis cliquez sur **Nouveau projet**.
3. En haut à gauche, cliquez sur « Projet sans titre » et renommez-le **Réservations DJ Louise**.
4. Effacez tout le texte de l'éditeur, puis collez le contenu du fichier `Code.gs` (en entier).
5. Cliquez sur l'icône **disquette** (Enregistrer).

## 2. Autoriser Gmail et Agenda
1. Dans la barre du haut, choisissez la fonction **autoriser** dans la liste, puis cliquez sur **Exécuter**.
2. Une fenêtre demande l'autorisation : **Examiner les autorisations**, choisissez le compte de Louise.
3. Google affiche « Google n'a pas validé cette application » : c'est normal, c'est votre propre script. Cliquez sur **Paramètres avancés**, puis **Accéder à Réservations DJ Louise (non sécurisé)**, puis **Autoriser**.

## 3. Mettre le script en ligne
1. En haut à droite : **Déployer** → **Nouveau déploiement**.
2. Cliquez sur la roue dentée à côté de « Sélectionner le type » → **Application Web**.
3. Réglages :
   - Description : `Réservations`
   - Exécuter en tant que : **Moi (louisebooking975@gmail.com)**
   - Qui peut accéder : **Tout le monde**
4. **Déployer**, puis copiez l'**URL de l'application Web** (elle finit par `/exec`).
5. Envoyez cette URL à Claude : il la colle dans la page de réservation.

## Bon à savoir
- Les mails partent depuis l'adresse de Louise. Limite gratuite : 100 mails par jour, largement suffisant.
- Les événements vont dans l'agenda principal de Louise, à l'heure de son fuseau horaire Google.
- Si vous modifiez le script plus tard : **Déployer** → **Gérer les déploiements** → crayon → Version : **Nouvelle version** → Déployer (l'URL reste la même).
