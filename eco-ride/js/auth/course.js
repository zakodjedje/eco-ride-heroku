console.log("[course] JS chargé");

const API_BASE = "/eco-ride-back";

function initCourse() {
  const box = document.getElementById("course-box");
  if (!box) {
    console.warn("[course] #course-box introuvable");
    return;
  }
  loadCurrentCourse(box);
}

async function loadCurrentCourse(box) {
  box.innerHTML = "Chargement…";
  try {
    const r = await fetch(`${API_BASE}/get-my-reservations.php`, { credentials: "include" });
    const data = await r.json();
    console.log("[course] data:", data);

    if (!data.success) {
      box.innerHTML = `<div class="alert alert-warning">Veuillez vous connecter.</div>`;
      return;
    }

    const items = data.items || [];
    const current = items.find(it => !["completed", "cancelled"].includes((it.res_status || "").toLowerCase()));
    if (!current) {
      box.innerHTML = `<div class="alert alert-info">Aucune course en cours.</div>`;
      return;
    }

    box.innerHTML = `
      <div class="card">
        <div class="card-body">
          <h5 class="card-title">Référence : <code>${current.trip_ref || "—"}</code></h5>
          <p class="card-text"><strong>Trajet:</strong> ${current.rider_depart} → ${current.rider_arrivee}</p>
          <button id="btn-complete" class="btn btn-success">Terminer la course</button>
        </div>
      </div>
    `;

    document.getElementById("btn-complete").addEventListener("click", async () => {
      const res = await fetch(`${API_BASE}/complete-reservation.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ reservation_id: current.reservation_id })
      });
      const json = await res.json();
      if (!json.success) {
        alert(json.message || "Erreur");
        return;
      }
      window.location.href = `/avis?ref=${encodeURIComponent(current.trip_ref || "")}`;
    });

  } catch (e) {
    console.error(e);
    box.innerHTML = `<div class="alert alert-danger">Erreur de chargement.</div>`;
  }
}

/* === DÉCLENCHEMENT ROBUSTE DANS UNE SPA ===
   - Si le DOM est déjà prêt → on lance tout de suite (setTimeout 0)
   - Sinon on écoute DOMContentLoaded
   - Fallback MutationObserver si l'HTML est injecté juste après
*/
function boot() {
  // 1) prêt tout de suite ?
  if (document.readyState !== "loading") {
    // laisse au routeur le temps d'injecter le HTML
    setTimeout(() => {
      if (document.getElementById("course-box")) return initCourse();

      // 2) fallback: attend que #course-box apparaisse
      const obs = new MutationObserver(() => {
        if (document.getElementById("course-box")) {
          obs.disconnect();
          initCourse();
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }, 0);
    return;
  }

  // 3) cas rare: page initiale avant DOMContentLoaded
  document.addEventListener("DOMContentLoaded", initCourse);
}

boot();
