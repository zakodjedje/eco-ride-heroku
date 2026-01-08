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
const normalizePath = (pathname) => {
  let p = pathname;

  if (FRONT_BASE && p.startsWith(FRONT_BASE)) {
    p = p.slice(FRONT_BASE.length) || "/";
  }

  p = p.replace(/\/index\.html$/, "/");
  if (p === "") p = "/";

  return p;
};

const getRouteByUrl = (url) => {
  for (const r of allRoutes) {
    if (r.url === url) return r;
  }
  return route404;
};

const redirectTo = (url) => window.location.replace(withBase(url));

const LoadContentPage = async () => {
  let path = stripBase(window.location.pathname);
path = path.replace(/\/index\.html$/, "/");
if (path === "") path = "/";

  const actualRoute = getRouteByUrl(path);

  // droits d'accès
  const roles = actualRoute.authorize || [];
  if (roles.length > 0) {
    if (roles.includes("disconnected")) {
      if (isConnected()) return redirectTo("/");
    } else {
      const roleUser = getRole();
      if (!roles.includes(roleUser)) return redirectTo("/");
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
