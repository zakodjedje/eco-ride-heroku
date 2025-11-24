import Route from "./Route.js";
import { allRoutes, websiteName } from "./allRoutes.js";

// ---------------------------------------
// DEBUG + helper
// ---------------------------------------
window.__ROUTER_READY__ = true;

// Helper: fetch avec message d'erreur clair
async function safeFetchText(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status} on ${url}`);
  return r.text();
}

// ---------------------------------------
// Détection du préfixe front (Heroku = /eco-ride)
// ---------------------------------------
// Si window.FRONT_BASE est donné par index.html, on l'utilise.
// Sinon on tente de deviner à partir de l'URL actuelle.
const FRONT_BASE = (typeof window.FRONT_BASE === "string")
  ? window.FRONT_BASE
  : (location.pathname.startsWith("/eco-ride/") ? "/eco-ride" : "");


// ---------------------------------------
// Normaliser le path SPA depuis l'URL réelle
// ex: "/eco-ride/index.html" -> "/"
// ---------------------------------------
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

// ---------------------------------------
// Route 404 (fallback)
// ---------------------------------------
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

// ---------------------------------------
// Charge le contenu d'une page (fragment + JS)
// ---------------------------------------
const LoadContentPage = async () => {
  const path = getCurrentPath();           // ⚠️ on utilise le path normalisé
  const actualRoute = getRouteByUrl(path);
  console.log("[ROUTER] path:", path, "→ route:", actualRoute);

  // Vérifier les droits d'accès à la page (si tu utilises authorize)
  const allRolessArray = actualRoute.authorize || [];
  if (allRolessArray.length > 0) {
    if (allRolessArray.includes("disconnected")) {
      if (typeof isConnected === "function" && isConnected()) {
        window.location.replace("/"); // "/" redirige vers /eco-ride/index.html via index.php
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

  // URL complète du HTML à charger :
  // FRONT_BASE = "/eco-ride" en prod -> "/eco-ride/pages/xxx.html"
  // FRONT_BASE = "" en local -> "pages/xxx.html"
  const htmlUrl = `${FRONT_BASE}/${actualRoute.pathHtml}`;
  console.log("[ROUTER] htmlUrl:", htmlUrl);

  // --- fetch sécurisé du fragment HTML ---
  let html;
  try {
    html = await safeFetchText(htmlUrl);
  } catch (e) {
    console.error("[ROUTER] HTML fetch fail:", e);
    document.getElementById("main-page").innerHTML =
      `<div style="padding:12px;border:1px solid #c00;background:#fee;color:#900">
         Erreur de chargement du fragment :<br>
         <code>${e.message}</code>
       </div>`;
    return; // stop → évite une page blanche
  }

  // --- Injection propre : on enlève header/footer/wrappers parasites s'ils arrivent ---
  const container = document.getElementById("main-page");
  const tmp = document.createElement("div");
  tmp.innerHTML = html.trim();
  tmp.querySelectorAll("html, head, body, header, footer").forEach(el => el.remove());
  container.innerHTML = "";
  container.append(...tmp.childNodes);

  // --- Import dynamique du JS associé à la route (si présent) ---
  if (actualRoute.pathJS) {
    const jsUrl = `${FRONT_BASE}/${actualRoute.pathJS}`;
    console.log("[ROUTER] jsUrl:", jsUrl);

    try {
      const module = await import(jsUrl);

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

  // Changement du titre de l’onglet
  document.title = actualRoute.title + " - " + websiteName;

  // Afficher / masquer des éléments en fonction du rôle
  if (typeof showAndHideElementsForRoles === "function") {
    showAndHideElementsForRoles();
  }
};

// ---------------------------------------
// Navigation SPA (liens <a> avec onclick="route(event)")
// ---------------------------------------
const routeEvent = (event) => {
  event = event || window.event;
  event.preventDefault();

  // href réel du lien cliqué (ex: "/eco-ride/signin" ou "/signin")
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
