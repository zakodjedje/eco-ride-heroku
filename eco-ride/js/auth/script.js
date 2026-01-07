const API_BASE = "/eco-ride-back";
const tokenCookieName = "accesstoken";
const roleCookieName = "role";

const signoutBtn = document.getElementById("signout-btn");

// Fonction utilitaires cookies
function setCookie(name, value, days) {
  let expires = "";
  if (days) {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    expires = "; expires=" + date.toUTCString();
  }
  document.cookie = name + "=" + (value || "") + expires + "; path=/";
}

function getCookie(name) {
  const nameEQ = name + "=";
  const ca = document.cookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1);
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length);
  }
  return null;
}

function eraseCookie(name) {
  document.cookie = name + '=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
}

// Gérer les tokens
function setToken(token) {
  setCookie(tokenCookieName, token, 7);
}

function getToken() {
  return getCookie(tokenCookieName);
}

function getRole() {
  return getCookie(roleCookieName);
}

function isConnected() {
  const token = getToken();
  return token !== null && token !== undefined;
}

// Déconnexion complète
function logout() {
  fetch(`${API_BASE}/logout.php`, {
    method: "POST",
    credentials: "include"
  })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        console.log("✅ Déconnexion réussie");

        // Supprimer cookies custom
        eraseCookie(tokenCookieName);
        eraseCookie(roleCookieName);

        // Mise à jour de l'interface
        const signoutBtn = document.getElementById("signout-btn");
        if (signoutBtn) signoutBtn.style.display = "none";

        const loginLink = document.getElementById("login-link");
        if (loginLink) loginLink.style.display = "block";

        const userInfo = document.getElementById("user-info");
        if (userInfo) userInfo.style.display = "none";

        // Optionnel : recharger la page
        // window.location.reload();
        location.replace("/signin");  // ou "/" si tu préfères
        return;
      } else {
        console.error("❌ Échec de la déconnexion");
      }
    })
    .catch(err => {
      console.error("Erreur logout:", err);
      location.replace("/signin");
    });
}

// Ciblage DOM après chargement


if (signoutBtn) {
  signoutBtn.addEventListener("click", logout);
}

// Affichage dynamique selon session utilisateur
function showAndHideElementsForRoles() {
  const userCo = isConnected();
  const role = getRole();

  const allElementsToEdit = document.querySelectorAll('[data-show]');
  allElementsToEdit.forEach(element => {
    switch (element.dataset.show) {
      case 'disconnected':
        element.style.display = userCo ? 'none' : 'block';
        break;
      case 'connected':
        element.style.display = userCo ? 'block' : 'none';
        break;
      case 'admin':
        element.style.display = (userCo && role === 'admin') ? 'block' : 'none';
        break;
      case 'employer':
        element.style.display = (userCo && role === 'employer') ? 'block' : 'none';
        break;
      case 'utilisateur':
        element.style.display = (userCo && role === 'utilisateur') ? 'block' : 'none';
        break;
      default:
        element.style.display = 'none';
    }
  });
}


// Vérification de session PHP
document.addEventListener("DOMContentLoaded", () => {
  fetch(`${API_BASE}/session-user.php`, {
    method: "GET",
    credentials: "include"
  })
    .then(res => res.json())
    .then(data => {
      console.log("🔁 Réponse JSON :", data);

      if (data.connected) {
        // On considère l'utilisateur comme connecté, donc on peut forcer un token en cookie
        setToken("true"); // juste une valeur repère
        setCookie("role", data.user.role || "utilisateur", 7);
        sessionStorage.setItem("user_id", data.user.id); // 


        // Affichage nom utilisateur
        const userInfo = document.getElementById("user-info");
        if (userInfo) {
          userInfo.style.display = "block";
          document.getElementById("username-display").textContent = `Bienvenue, ${data.user.username}`;
        }

        const loginLink = document.getElementById("login-link");
        if (loginLink) loginLink.style.display = "none";
      } else {
        eraseCookie("accesstoken");
        eraseCookie("role");

        const userInfo = document.getElementById("user-info");
        if (userInfo) userInfo.style.display = "none";

        const loginLink = document.getElementById("login-link");
        if (loginLink) loginLink.style.display = "block";
      }

      // ➜ Met à jour les éléments dynamiques (connexion/déconnexion)
      showAndHideElementsForRoles();
    })
    .catch(err => {
      console.error("Erreur de vérification de session :", err);
    });
});
   //role
  
   // 1) Récupère la session (utilisée partout)
async function getSession() {
  const res = await fetch(`${API_BASE}/session-user.php`, { credentials: "include" });
  return res.json(); // {connected, user:{ back_role, ... }}
}

// 2) Vérifie si l'user a un des rôles autorisés (admin a accès à tout)
function isBackRoleAllowed(backRole, allowed = []) {
  if (backRole === "admin") return true;          // admin = passe-partout
  return allowed.includes(backRole);              // ex. ['employer'] ou ['admin']
}

// 3) Garde de page (redirige si non autorisé)
async function requireBackRoleOrRedirect(allowed = [], redirectIfDenied = "/") {
  try {
    const s = await getSession();
    if (!s.connected) { location.href = "/signin.html"; return false; }
    const br = s.user?.back_role || "none";
    const ok = isBackRoleAllowed(br, allowed);
    if (!ok) { location.href = redirectIfDenied; return false; }
    return true;
  } catch (e) {
    console.error("Guard error:", e);
    location.href = "/signin.html";
    return false;
  }
}

// (optionnel) Masquer/afficher des éléments du DOM selon back_role
async function toggleBackUI() {
  try {
    const s = await getSession();
    const br = s.connected ? (s.user?.back_role || "none") : "none";
    const isAdmin = br === "admin";
    const isEmployer = isAdmin || br === "employer";

    document.querySelectorAll('[data-back="admin-only"]').forEach(el => {
      el.style.display = isAdmin ? "" : "none";
    });
    document.querySelectorAll('[data-back="employer-only"]').forEach(el => {
      el.style.display = isEmployer ? "" : "none";
    });
  } catch (e) {
    console.error("toggleBackUI error:", e);
  }
}
window.toggleBackUI = toggleBackUI;
