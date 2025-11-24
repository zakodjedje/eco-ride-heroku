import Route from "./Route.js";
import { allRoutes, websiteName } from "./allRoutes.js";

// -----------------------------------------------------
// DEBUG + helpers
// -----------------------------------------------------
window.__ROUTER_READY__ = true;

// [AJOUT] Helper pour construire des URLs propres (évite //)
function joinUrl(base, path) {
  if (!base) return `/${path}`.replace(/\/{2,}/g, "/");
  return `${base}/${path}`.replace(/\/{2,}/g, "/");
}

// Helper: fetch avec message d'erreur clair
async function safeFetchText(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status} on ${url}`);
  return r.text();
}

// -----------------------------------------------------
// [AJOUT] FRONT_BASE : on utilise d’abord la valeur fournie par index.html
// sinon on déduit depuis l’URL
// -----------------------------------------------------
const FRONT_BASE = (typeof window.FRONT_BASE === "string")
  ? window.FRONT_BASE
  : (location.pathname.startsWith("/eco-ride/") ? "/eco-ride" : "");

// -----------------------------------------------------
// Normaliser le path SPA depuis l'URL réelle
// -----------------------------------------------------
function getCurrentPath() {
  let path = window.location.pathname;

  // Enlève le préfixe /eco-ride si présent
  if (FRONT_BASE && path.startsWith(FRONT_BASE)) {
    path = path.slice(FRONT_BASE.length);
  }

  // Cas page d'accueil
  if (path === "" || path === "/" || path === "/index.html") {
    path = "/";
  }
  return path; // ex: "/", "/signin", "/covoiturage", ...
}

// Route 404 (fallback)
const route404 = new Route("404", "Page introuvable", "pages/404.html", []);

// Cherche la route correspondant à une URL donnée
const getRouteByUrl = (url) => {
  let currentRoute = null;
  allRoutes.forEach((element) => {
    if (element.url == url) currentRoute = element;
  });
  return currentRoute ?? route404;
};

// -----------------------------------------------------
// Charge le contenu d'une page (fragment + JS)
// -----------------------------------------------------
const LoadContentPage = async () => {
  const path = getCurrentPath();
  const actualRoute = getRouteByUrl(path);
  console.log("[ROUTER] path:", path, "→ route:", actualRoute);

  // Vérifier les droits d'accès à la page (si tu utilises authorize)
  const allRolessArray = actualRoute.authorize || [];
  if (allRolessArray.length > 0) {
    if (allRolessArray.includes("disconnected")) {
      if (typeof isConnected === "function" && isConnected()) {
        window.location.replace("/");
        return;
      }
    } else {
      const roleUser = (typeof getRole === "function") ? getRole() : "disconnected";
      if (!allRolessArray.includes(roleUser)) {
        window.location.replace("/");
        return;
      }
    }
  }

  // [AJOUT] Construire l'URL du fragment en tenant compte du FRONT_BASE
  const htmlUrl = joinUrl(FRONT_BASE, actualRoute.pathHtml);
  console.log("[ROUTER] htmlUrl:", htmlUrl);

  // [AJOUT] fetch sécurisé (affiche une bannière au lieu d'une page blanche)
  let html;
  try {
    html = await safeFetchText(htmlUrl);
  } catch (e) {
    // petit fallback automatique si FRONT_BASE n’était pas fixé
    const tryUrl = joinUrl("/eco-ride", actualRoute.pathHtml);
    if (htmlUrl !== tryUrl) {
      console.warn("[ROUTER] fallback htmlUrl:", tryUrl);
      html = await safeFetchText(tryUrl);
    } else {
      console.error("[ROUTER] HTML fetch fail:", e);
      document.getElementById("main-page").innerHTML =
        `<div style="padding:12px;border:1px solid #c00;background:#fee;color:#900">
           Erreur de chargement du fragment :<br>
           <code>${e.message}</code>
         </div>`;
      return;
    }
  }

  // Injection propre (supprime <header>/<footer> parasites si jamais)
  const container = document.getElementById("main-page");
  const tmp = document.createElement("div");
  tmp.innerHTML = html.trim();
  tmp.querySelectorAll("html, head, body, header, footer").forEach(el => el.remove());
  container.innerHTML = "";
  container.append(...tmp.childNodes);

  // Chargement éventuel du JS associé à la route
  if (actualRoute.pathJS) {
    const primaryJsUrl = joinUrl(FRONT_BASE, actualRoute.pathJS);
    console.log("[ROUTER] jsUrl:", primaryJsUrl);

    try {
      const module = await import(primaryJsUrl);

      if (actualRoute.url === "/covoiturage" &&
          typeof module.initCovoiturage === "function") {
        module.initCovoiturage();
      }
      if (actualRoute.url === "/account" &&
          typeof module.initAccountPage === "function") {
        module.initAccountPage();
      }
      if (actualRoute.url === "/signin" &&
          typeof module.initSignin === "function") {
        module.initSignin();
      }
      if (actualRoute.url === "/signup" &&
          typeof module.initSignup === "function") {
        module.initSignup();
      }
      if (actualRoute.url === "/detailCovoit" &&
          typeof module.initDetailCovoit === "function") {
        module.initDetailCovoit();
      }
    } catch (e) {
      // [AJOUT] fallback auto si FRONT_BASE manquant
      const fallbackJsUrl = joinUrl("/eco-ride", actualRoute.pathJS);
      if (primaryJsUrl !== fallbackJsUrl) {
        console.warn("[ROUTER] fallback jsUrl:", fallbackJsUrl);
        const module = await import(fallbackJsUrl);

        if (actualRoute.url === "/covoiturage" &&
            typeof module.initCovoiturage === "function") {
          module.initCovoiturage();
        }
        if (actualRoute.url === "/account" &&
            typeof module.initAccountPage === "function") {
          module.initAccountPage();
        }
        if (actualRoute.url === "/signin" &&
            typeof module.initSignin === "function") {
          module.initSignin();
        }
        if (actualRoute.url === "/signup" &&
            typeof module.initSignup === "function") {
          module.initSignup();
        }
        if (actualRoute.url === "/detailCovoit" &&
            typeof module.initDetailCovoit === "function") {
          module.initDetailCovoit();
        }
      } else {
        console.error("[ROUTER] import failed:", e);
        container.insertAdjacentHTML(
          "afterbegin",
          `<div style="padding:12px;border:1px solid #c00;background:#fee;color:#900;margin-bottom:12px">
             Erreur chargement du script de page.<br>
             <code>${e.message}</code>
           </div>`
        );
      }
    }
  }

  // Titre onglet + UI
  document.title = actualRoute.title + " - " + websiteName;
  if (typeof showAndHideElementsForRoles === "function") {
    showAndHideElementsForRoles();
  }
};

// Navigation SPA
const routeEvent = (event) => {
  event = event || window.event;
  event.preventDefault();

  const href = event.target.getAttribute("href") || "/";
  const spaPath = href;
  const urlPath = (FRONT_BASE || "") + (spaPath === "/" ? "/" : spaPath);
  window.history.pushState({}, "", urlPath);
  LoadContentPage();
};

window.onpopstate = LoadContentPage;
window.route = routeEvent;

// Premier chargement
LoadContentPage();
