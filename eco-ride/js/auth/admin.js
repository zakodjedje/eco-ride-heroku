// admin.js — boot robuste SPA

function onAdmin() {
  return location.pathname === "/admin";
}

async function getSession() {
  const r = await fetch("http://localhost:8000/session-user.php", { credentials: "include" });
  return r.json();
}
async function requireBackRoleOrRedirect(allowed = [], redirect = "/") {
  const s = await getSession();
  if (!s.connected) {
    if (location.pathname !== "/signin") location.replace("/signin");
    return false;
  }
  const br = s.user?.back_role || "none";
  const ok = (br === "admin") || allowed.includes(br);
  if (!ok) {
    if (location.pathname !== redirect) location.replace(redirect);
    return false;
  }
  return true;
}

const safe = (s="") => s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");

// Attends qu’un élément existe dans le DOM (utile en SPA)
function waitForElement(sel, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const elNow = document.querySelector(sel);
    if (elNow) return resolve(elNow);
    const obs = new MutationObserver(() => {
      const el = document.querySelector(sel);
      if (el) { obs.disconnect(); resolve(el); }
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(() => { obs.disconnect(); reject(new Error("timeout")); }, timeoutMs);
  });
}

async function loadUsers({ q = "", limit = 50, offset = 0 } = {}) {
  const box = document.getElementById("users-list");
  if (!box) return;
  box.textContent = "Chargement…";
  try {
    const params = new URLSearchParams({ limit, offset });
    if (q) params.set("q", q);
    const r = await fetch(`http://localhost:8000/admin-users-list.php?${params.toString()}`, { credentials: "include" });
    if (!r.ok) { box.textContent = `Erreur (${r.status})`; return; }

    const data = await r.json();
    if (!data.ok) { box.textContent = "Erreur de chargement."; return; }
    if (!data.items.length) { box.textContent = "Aucun compte client."; return; }

    const rows = data.items.map(u => `
      <tr>
        <td>#${u.id}</td>
        <td>${safe(u.username ?? "-")}</td>
        <td>${safe(u.email ?? "-")}</td>
        <td>${safe(u.role ?? "-")}</td>
        <td>${safe(u.back_role ?? "-")}</td>
        <td><button data-del="${u.id}">🗑️ Supprimer</button></td>
      </tr>
    `).join("");

    box.innerHTML = `
      <table border="1" cellpadding="6" style="width:100%; border-collapse:collapse;">
        <thead>
          <tr><th>ID</th><th>Username</th><th>Email</th><th>Role</th><th>Back role</th><th>Action</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;

    // (re)bind une seule fois à chaque rendu
    box.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-del]");
      if (!btn) return;
      const id = parseInt(btn.dataset.del, 10);
      if (!Number.isInteger(id)) return;
      if (!confirm(`Supprimer le compte #${id} ?`)) return;

      btn.disabled = true;
      try {
        const rr = await fetch("http://localhost:8000/admin-user-delete.php", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: id })
        });
        const out = await rr.json();
        if (out.ok) {
          const qNow = document.getElementById("search-q")?.value?.trim() || "";
          loadUsers({ q: qNow, limit, offset });
        } else {
          alert(out.error || "Suppression impossible");
        }
      } catch (err) {
        console.error(err);
        alert("Erreur réseau.");
      } finally {
        btn.disabled = false;
      }
    }, { once: true });

  } catch (e) {
    console.error(e);
    box.textContent = "Erreur réseau.";
  }
}

async function initAdminPage() {
  if (!(await requireBackRoleOrRedirect(["admin"]))) return;

  // Attendre que le HTML injecté par la route soit là
  try { await waitForElement("#users-list"); } catch { /* ignore */ }

  const btnReload = document.getElementById("btn-reload");
  const btnSearch = document.getElementById("btn-search");
  const searchInp = document.getElementById("search-q");

  btnReload?.addEventListener("click", () => {
    const q = searchInp?.value?.trim() || "";
    loadUsers({ q });
  });
  btnSearch?.addEventListener("click", () => {
    const q = searchInp?.value?.trim() || "";
    loadUsers({ q });
  });

  loadUsers();
}

// Boot robuste : au chargement initial + navigations SPA
(function bootAdmin() {
  if (!onAdmin()) return;
  if (window.__ADMIN_BOOTED) return;
  window.__ADMIN_BOOTED = true;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAdminPage, { once: true });
  } else {
    // DOM déjà prêt (cas SPA) → init tout de suite
    initAdminPage();
  }

  // Si ton routeur change de page via popstate / liens SPA, re-tente l’init
  window.addEventListener("popstate", () => { if (onAdmin()) initAdminPage(); });
  document.body.addEventListener("click", (e) => {
    const a = e.target.closest?.('a[data-link]');
    if (a) setTimeout(() => { if (onAdmin()) initAdminPage(); }, 0);
  });
})();
