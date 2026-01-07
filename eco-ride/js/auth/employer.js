// employer.js — version resserrée

// 1) N'activer que sur la route /employer
function onEmployer() { 
  // si jamais tu as des sous-routes, passe en startsWith("/employer")
  return location.pathname === "/employer"; 
}

// 2) Garde générique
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

// util: échappement basique pour commentaire
const safe = (s="") => s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");

// 3) Chargement de la liste
async function loadReviews() {
  const box = document.getElementById("reviews-list");
  if (!box) return; // au cas où l'HTML n'est pas là
  box.textContent = "Chargement…";
  try {
    const r = await fetch("http://localhost:8000/employer-avis-list.php?limit=100&offset=0", { credentials: "include" });
    if (!r.ok) { box.textContent = `Erreur (${r.status})`; return; }
    const data = await r.json();
    if (!data.ok) { box.textContent = "Erreur de chargement des avis."; return; }
    if (!data.items.length) { box.textContent = "Aucun avis."; return; }

    const rows = data.items.map(it => `
      <tr>
        <td>#${it.id}</td>
        <td>${it.rating ?? "-"}/5</td>
        <td>${safe(it.comment)}</td>
        <td>${it.driver_username ?? "-"} (${it.driver_email ?? "-"})</td>
        <td>${it.rider_username ?? "-"} (${it.rider_email ?? "-"})</td>
        <td>${it.trip_id ?? "-"}</td>
        <td>${it.created_at ?? "-"}</td>
        <td><button data-del="${it.id}">🗑️ Supprimer</button></td>
      </tr>
    `).join("");

    box.innerHTML = `
      <table border="1" cellpadding="6" style="width:100%; border-collapse:collapse;">
        <thead>
          <tr>
            <th>ID</th><th>Note</th><th>Commentaire</th>
            <th>Chauffeur</th><th>Passager</th>
            <th>Trip</th><th>Créé</th><th>Action</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;

    // handler de suppression (sur le conteneur, et on le rebinde à chaque reload)
    box.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-del]");
      if (!btn) return;
      const id = btn.dataset.del; // ⚠️ laisser en string (ObjectId)
      if (!confirm(`Supprimer l'avis #${id} ? Cette action est définitive.`)) return;
      btn.disabled = true;
      try {
        const rr = await fetch("http://localhost:8000/employer-avis-delete.php", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ review_id: id })
        });
        const out = await rr.json();
        if (out.ok) {
          await loadReviews(); // refresh
        } else {
          alert("Suppression impossible: " + (out.error || "erreur inconnue"));
        }
      } catch (err) {
        console.error(err);
        alert("Erreur réseau.");
      } finally {
        btn.disabled = false;
      }
    }, { once: true }); // évite l’empilement de listeners

  } catch (e) {
    console.error(e);
    box.textContent = "Erreur réseau.";
  }
}

// 4) Boot page — uniquement sur /employer + anti double-init
(function bootEmployer() {
  if (!onEmployer()) return;
  if (window.__EMPLOYER_BOOTED) return;
  window.__EMPLOYER_BOOTED = true;

  document.addEventListener("DOMContentLoaded", async () => {
    if (!(await requireBackRoleOrRedirect(["employer"]))) return;
    document.getElementById("reload-reviews")?.addEventListener("click", loadReviews);
    loadReviews();
  });
})();
