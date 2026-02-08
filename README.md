ECORIDE 

Eco-Ride est une application de covoiturage avec :
- un front end (HTML/CSS/JS + Router)
- un back end php (API) + mysql
- un système de matching Rider ↔ Driver qui crée une réservation.

Heroku prod : https://eco-ride1-9d735ec2b553.herokuapp.com/




- Connexion via session php
- Publication d’une demande (rider/driver)
- matching (même départ/arrivée, même jour, tolérance horaire)
- Création d’une réservation (pending)
- Page mes covoits : liste des réservations + action conducteur (accepter/refuser)





- Front : HTML / CSS (Bootstrap) / JavaScript (modules)
- Back : PHP (PDO, sessions)
- DB : MySQL (JawsDB en production)
- Déploiement : Heroku



Structure

- `eco-ride/` : Front (pages + JS)
- `eco-ride-back/` : Back (endpoints PHP)



Prérequis

- PHP 8+
- MySQL (si test en local)
- Git



LANCER EN LOCAL

Demarré le BACK:
Dans un terminal :


cd eco-ride-back
php -S localhost:8000

Démarré le front
Dans un terminal :


cd eco-ride-back
php -S localhost:8001
