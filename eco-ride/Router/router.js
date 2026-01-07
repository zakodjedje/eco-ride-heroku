import Route from "./Route.js";
import { allRoutes, websiteName } from "./allRoutes.js";

// Bases (définies chez toi via config inline)
const FRONT_BASE = (window.FRONT_BASE || "").replace(/\/$/, ""); // "/eco-ride" ou ""

const withBase = (p) => (FRONT_BASE ? `${FRONT_BASE}${p}` : p);

// Création d'une route pour la page 404 (page introuvable)
const route404 = new Route("404", "Page introuvable", "/eco-ride/pages/404.html", []);


// Normalise le path pour matcher les urls de allRoutes (qui sont du style "/signin")
const normalizePath = (pathname) => {
  let p = pathname;

  // retire le FRONT_BASE si présent
  if (FRONT_BASE && p.startsWith(FRONT_BASE)) {
    p = p.slice(FRONT_BASE.length) || "/";
  }

  // "/index.html" -> "/"
  p = p.replace(/\/index\.html$/, "/");

  // sécurité
  if (p === "") p = "/";

  return p;
};

// Fonction pour récupérer la route correspondant à une URL donnée
const getRouteByUrl = (url) => {
  let currentRoute = null;

  allRoutes.forEach((element) => {
    if (element.url === url) currentRoute = element;
  });

  return currentRoute ?? route404;
};

// helper redirection (respecte FRONT_BASE)
const redirectTo = (url) => window.location.replace(withBase(url));

// Fonction pour charger le contenu de la page
const LoadContentPage = async () => {
 let path = window.location.pathname.replace("/eco-ride", "");
if (path === "" || path === "/index.html") path = "/";

  const actualRoute = getRouteByUrl(path);

  // Vérifier les droits d'acces a la page
  const allRolessArray = actualRoute.authorize;

  if (allRolessArray.length > 0) {
    if (allRolessArray.includes("disconnected")) {
      if (isConnected()) redirectTo("/");
    } else {
      const roleUser = getRole();
      if (!allRolessArray.includes(roleUser)) redirectTo("/");
    }
  }

  // Récupération du contenu HTML de la route
 const htmlText = await fetch(actualRoute.pathHtml).then(r => r.text());
const doc = new DOMParser().parseFromString(htmlText, "text/html");

// on prend le <main> si présent, sinon le body
const content = doc.querySelector("main")?.innerHTML ?? doc.body.innerHTML;

document.getElementById("main-page").innerHTML = content;

  if (actualRoute.pathJS) {
    import(actualRoute.pathJS).then((module) => {
      if (actualRoute.url === "/covoiturage" && typeof module.initCovoiturage === "function") {
        module.initCovoiturage();
      }
      if (actualRoute.url === "/account" && typeof module.initAccountPage === "function") {
        module.initAccountPage();
      }
      if (actualRoute.url === "/signin" && typeof module.initSignin === "function") {
        module.initSignin();
      }
      if (actualRoute.url === "/signup" && typeof module.initSignup === "function") {
        module.initSignup();
      }
    });
  }

  document.title = actualRoute.title + " - " + websiteName;

  showAndHideElementsForRoles();
};

// Fonction pour gérer les événements de routage (clic sur les liens)
const routeEvent = (event) => {
  event = event || window.event;
  event.preventDefault();

  const link = event.target.closest("a");
  if (!link) return;

  const href = link.getAttribute("href");
  if (!href) return;

  // construit une URL interne cohérente
  const newUrl = href.startsWith("http")
    ? href
    : href.startsWith(FRONT_BASE)
      ? href
      : withBase(href.startsWith("/") ? href : `/${href}`);

  window.history.pushState({}, "", newUrl);
  LoadContentPage();
};

window.onpopstate = LoadContentPage;
window.route = routeEvent;

LoadContentPage();
