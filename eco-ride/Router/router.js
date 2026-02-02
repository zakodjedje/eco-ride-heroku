import Route from "./Route.js";
import { allRoutes, websiteName } from "./allRoutes.js";

// Base front (ex: "/eco-ride" sur Heroku, "" en local)
const FRONT_BASE = (window.FRONT_BASE || "").replace(/\/$/, "");
const withBase = (p) => (FRONT_BASE ? `${FRONT_BASE}${p}` : p);

// Ajoute FRONT_BASE seulement si besoin (pour éviter "/eco-ride/eco-ride/...")
const addBase = (p) => {
  if (!p) return p;
  if (!FRONT_BASE) return p;
  if (p.startsWith(FRONT_BASE)) return p;
  if (p.startsWith("/")) return FRONT_BASE + p;
  return p;
};

// Page 404
const route404 = new Route("404", "Page introuvable", addBase("/pages/404.html"), []);

// Normalise l'URL pour matcher allRoutes ("/signin", "/account", etc.)
const stripBase = (pathname) => {
  if (FRONT_BASE && pathname.startsWith(FRONT_BASE)) {
    return pathname.slice(FRONT_BASE.length) || "/";
  }
  return pathname;
};


const getRouteByUrl = (url) => {
  for (const r of allRoutes) {
    if (r.url === url) return r;
  }
  return route404;
};

const redirectTo = (url) => window.location.replace(withBase(url));

const LoadContentPage = async () => {

  if (FRONT_BASE && !location.pathname.startsWith(FRONT_BASE)) {
  history.replaceState({}, "", FRONT_BASE + location.pathname);
}

  let path = stripBase(window.location.pathname);
path = path.replace(/\/index\.html$/, "/");
if (path === "") path = "/";

  const actualRoute = getRouteByUrl(path);

  // droits d'accès
const roles = actualRoute.authorize || [];

if (roles.length > 0) {
  const userCo = isConnected();     // basé sur ton cookie accesstoken
  const roleUser = getRole();       // ex: admin / driver / user

  // ✅ pages accessibles seulement si on est connecté
  if (roles.includes("connected") && !userCo) {
    return redirectTo("/signin");
  }

  // ✅ pages accessibles seulement si on est déconnecté
  if (roles.includes("disconnected") && userCo) {
    return redirectTo("/");
  }

  // ✅ si tu veux limiter à des rôles (admin/employer/etc)
  const onlyRoles = roles.filter(r => r !== "connected" && r !== "disconnected");
  if (onlyRoles.length > 0 && !onlyRoles.includes(roleUser)) {
    return redirectTo("/");
  }
}


  // ✅ IMPORTANT: addBase sur le HTML
  const htmlText = await fetch(addBase(actualRoute.pathHtml)).then(r => r.text());
  const doc = new DOMParser().parseFromString(htmlText, "text/html");
  const content = doc.querySelector("main")?.innerHTML ?? doc.body.innerHTML;
  document.getElementById("main-page").innerHTML = content;

  // ✅ IMPORTANT: addBase sur le JS
  if (actualRoute.pathJS) {
    import(addBase(actualRoute.pathJS)).then((module) => {
      if (actualRoute.url === "/covoiturage" && typeof module.initCovoiturage === "function") module.initCovoiturage();
      if (actualRoute.url === "/account" && typeof module.initAccountPage === "function") module.initAccountPage();
      if (actualRoute.url === "/signin" && typeof module.initSignin === "function") module.initSignin();
      if (actualRoute.url === "/signup" && typeof module.initSignup === "function") module.initSignup();
      if ((actualRoute.url || "").toLowerCase() === "/mescovoits" && typeof module.initMesCovoitPage === "function") {
  module.initMesCovoitPage();
}
}

    });
  }

  document.title = actualRoute.title + " - " + websiteName;
  showAndHideElementsForRoles();
};

const routeEvent = (event) => {
  event = event || window.event;
  event.preventDefault();

  const link = event.target.closest("a");
  if (!link) return;

  const href = link.getAttribute("href");
  if (!href) return;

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
