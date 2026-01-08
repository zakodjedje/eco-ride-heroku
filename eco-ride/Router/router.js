import Route from "./Route.js";
import { allRoutes, websiteName } from "./allRoutes.js";

// Base front ("/eco-ride" sur Heroku, "" en local)
const FRONT_BASE = (window.FRONT_BASE || "").replace(/\/$/, "");
const withBase = (p) => (FRONT_BASE ? FRONT_BASE + p : p);

// Ajoute FRONT_BASE aux chemins "/pages/..." "/js/..."
const addBase = (p) => {
  if (!p || !FRONT_BASE) return p;
  if (p.startsWith(FRONT_BASE)) return p;
  return p.startsWith("/") ? FRONT_BASE + p : p;
};

// Transforme "/eco-ride/signin" -> "/signin" (pour matcher allRoutes)
const normalizePath = (pathname) => {
  let p = pathname;
  if (FRONT_BASE && p.startsWith(FRONT_BASE)) p = p.slice(FRONT_BASE.length) || "/";
  p = p.replace(/\/index\.html$/, "/");
  if (p === "") p = "/";
  return p;
};

// Force l’URL à rester sous FRONT_BASE (ex: /signin -> /eco-ride/signin) sans recharger
const canonicalizeUrl = () => {
  if (!FRONT_BASE) return;
  const wanted = withBase(normalizePath(location.pathname));
  if (location.pathname !== wanted) history.replaceState({}, "", wanted);
};

// 404
const route404 = new Route("404", "Page introuvable", withBase("/pages/404.html"), []);

const getRouteByUrl = (url) => allRoutes.find(r => r.url === url) || route404;

const redirectTo = (url) => location.replace(withBase(url));

async function LoadContentPage() {
  canonicalizeUrl();

  const path = normalizePath(location.pathname);
  const actualRoute = getRouteByUrl(path);

  // Droits d'accès
  const roles = actualRoute.authorize || [];
  if (roles.length) {
    if (roles.includes("disconnected")) {
      if (isConnected()) return redirectTo("/");
    } else {
      if (!roles.includes(getRole())) return redirectTo("/");
    }
  }

  // HTML
  const htmlText = await fetch(addBase(actualRoute.pathHtml)).then(r => r.text());
  const doc = new DOMParser().parseFromString(htmlText, "text/html");
  document.getElementById("main-page").innerHTML =
    doc.querySelector("main")?.innerHTML ?? doc.body.innerHTML;

  // JS (on appelle les init si elles existent)
  if (actualRoute.pathJS) {
    const module = await import(addBase(actualRoute.pathJS));
    module.initCovoiturage?.();
    module.initAccountPage?.();
    module.initSignin?.();
    module.initSignup?.();
  }

  document.title = actualRoute.title + " - " + websiteName;
  showAndHideElementsForRoles();
}

// Clic sur liens internes (SPA)
function routeEvent(event) {
  const a = event.target.closest("a");
  if (!a) return;

  const href = a.getAttribute("href");
  if (!href || href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:")) return;

  event.preventDefault();
  const p = href.startsWith("/") ? href : "/" + href;
  history.pushState({}, "", withBase(p));
  LoadContentPage();
}

document.addEventListener("click", routeEvent);
window.onpopstate = LoadContentPage;

LoadContentPage();
