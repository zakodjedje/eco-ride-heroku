import Route from "./Route.js";
import { allRoutes, websiteName } from "./allRoutes.js";

// Détecte le "préfixe" du front (prod Heroku = /eco-ride)
const FRONT_BASE = (() => {
  const p = window.location.pathname;
  // Si l'URL commence par /eco-ride/, on considère que tout le front est là
  if (p.startsWith("/eco-ride/")) return "/eco-ride";
  return ""; // sinon (local éventuel)
})();

// Normalise le path pour le router SPA
// ex: "/eco-ride/index.html" -> "/"
function getCurrentPath() {
  let path = window.location.pathname; // ex: "/eco-ride/index.html"

  // Enlève le préfixe /eco-ride si présent
  if (FRONT_BASE && path.startsWith(FRONT_BASE)) {
    path = path.slice(FRONT_BASE.length); // ex: "/index.html"
  }

  // Cas page d'accueil
  if (path === "" || path === "/" || path === "/index.html") {
    path = "/";
  }

  return path; // ex: "/", "/signin", "/covoiturage", ...
}

// Route 404 (page introuvable)
const route404 = new Route("404", "Page introuvable", "pages/404.html", []);

// Cherche la route correspondant à une URL donnée (path SPA)
const getRouteByUrl = (url) => {
  let currentRoute = null;
  allRoutes.forEach((element) => {
    if (element.url == url) {
      currentRoute = element;
    }
  });
  // Si aucune route trouvée -> 404
  if (currentRoute != null) {
    return currentRoute;
  } else {
    return route404;
  }
};

// Charge le contenu de la page
const LoadContentPage = async () => {
  const path = getCurrentPath();           // ⚠️ on utilise le path normalisé
  const actualRoute = getRouteByUrl(path);

  // Vérifier les droits d'accès à la page
  const allRolessArray = actualRoute.authorize;
  if (allRolessArray.length > 0) {
    if (allRolessArray.includes("disconnected")) {
      if (isConnected()) {
        window.location.replace("/"); // "/" redirige vers /eco-ride/index.html via index.php
      }
    } else {
      const roleUser = getRole();
      if (!allRolessArray.includes(roleUser)) {
        window.location.replace("/");
      }
    }
  }

  // URL complète du HTML à charger :
  // FRONT_BASE = "/eco-ride" en prod -> "/eco-ride/pages/xxx.html"
  // FRONT_BASE = "" en local -> "/pages/xxx.html" ou autre selon ton contexte
  const htmlUrl = `${FRONT_BASE}/${actualRoute.pathHtml}`;
  const html = await fetch(htmlUrl).then((data) => data.text());

  // Injection du HTML dans #main-page
  document.getElementById("main-page").innerHTML = html;

  // Chargement éventuel du JS associé à la route
  if (actualRoute.pathJS) {
    // On construit aussi une URL absolue pour le JS
    const jsUrl = `${FRONT_BASE}/${actualRoute.pathJS}`;
    import(jsUrl).then((module) => {
      if (
        actualRoute.url === "/covoiturage" &&
        typeof module.initCovoiturage === "function"
      ) {
        module.initCovoiturage();
      }
      if (
        actualRoute.url === "/account" &&
        typeof module.initAccountPage === "function"
      ) {
        module.initAccountPage();
      }
      if (
        actualRoute.url === "/signin" &&
        typeof module.initSignin === "function"
      ) {
        module.initSignin();
      }
      if (
        actualRoute.url === "/signup" &&
        typeof module.initSignup === "function"
      ) {
        module.initSignup();
      }
    });
  }

  // Changement du titre de l’onglet
  document.title = actualRoute.title + " - " + websiteName;

  // Afficher / masquer des éléments en fonction du rôle
  showAndHideElementsForRoles();
};

// Gère les clics sur les liens SPA
const routeEvent = (event) => {
  event = event || window.event;
  event.preventDefault();

  // href réel du lien cliqué (ex: "https://.../eco-ride/signin" ou "http://.../signin")
  const href = event.target.getAttribute("href") || "/";
  // href est un "path SPA" : "/", "/signin", "/covoiturage", etc.
  const spaPath = href;

  // On construit l'URL réelle à afficher dans la barre du navigateur
  const urlPath = FRONT_BASE + (spaPath === "/" ? "/" : spaPath);
  window.history.pushState({}, "", urlPath);

  // Recharge le contenu en fonction du path SPA
  LoadContentPage();
};

// Retour arrière / avant dans l'historique
window.onpopstate = LoadContentPage;

// Fonction globale appelée dans le HTML : <a href="/signin" onclick="route(event)">
window.route = routeEvent;

// Premier chargement
LoadContentPage();
