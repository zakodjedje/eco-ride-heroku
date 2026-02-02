console.log("📌 mescovoit.js chargé");

const API_BASE = (window.API_BASE || "/eco-ride-back").replace(/\/$/, "");

export async function initMesCovoitPage() {
  console.log("🚗 Page Mes covoit chargée");

  const container = document.getElementById("mes-covoits-list");
  if (!container) return;

  container.innerHTML = "Chargement...";

// après container.innerHTML = ""; + items.forEach(...)
container.onclick = async (e) => {
  const acceptBtn = e.target.closest(".btn-accept");
  const refuseBtn = e.target.closest(".btn-refuse");
  if (!acceptBtn && !refuseBtn) return;

  const reservationId = Number((acceptBtn || refuseBtn).dataset.id);
  const status = acceptBtn ? "accepted" : "cancelled";

  try {
    const res2 = await fetch(`${API_BASE}/update-reservation-status.php`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reservation_id: reservationId, status }),
    });

    const data2 = await res2.json().catch(() => null);
    console.log("✅ update reservation:", res2.status, data2);

    if (!res2.ok || !data2?.success) {
      alert("Erreur: " + (data2?.message || res2.status));
      return;
    }

    // ✅ le plus simple : recharger la liste
    initMesCovoitPage();

  } catch (err) {
    console.error(err);
    alert("Erreur réseau");
  }
};



  try {
    const res = await fetch(`${API_BASE}/get-my-reservations.php`, {
      method: "GET",
      credentials: "include",
    });

    const data = await res.json();
    console.log("📦 get-my-reservations:", data);

    if (!res.ok || !data.success) {
      container.innerHTML = `<p class="text-danger">${data.message || data.error || "Erreur"}</p>`;
      return;
    }

    const items = Array.isArray(data.items) ? data.items : [];
    if (items.length === 0) {
      container.innerHTML = `<p class="text-muted">Aucun covoiturage pour le moment.</p>`;
      return;
    }

    container.innerHTML = "";
    items.forEach((r) => {
      container.insertAdjacentHTML("beforeend", makeCard(r));
    });

  } catch (err) {
    console.error(err);
    container.innerHTML = `<p class="text-danger">Erreur réseau</p>`;
  }
}

function makeCard(r) {
  const statusText = getStatusText(r.status);

  // bouton actions uniquement si je suis driver et pending
  const actions = (r.is_driver && r.status === "pending")
    ? `
      <div class="mt-2 d-flex gap-2">
        <button class="btn btn-success btn-accept" data-id="${r.reservation_id}">Accepter</button>
        <button class="btn btn-danger btn-refuse" data-id="${r.reservation_id}">Refuser</button>
      </div>
    `
    : "";

  return `
  <div class="card mb-3">
    <div class="card-body">
      <h5 class="card-title">Trajet ${r.driver_depart} → ${r.driver_arrivee}</h5>

      <p class="card-text">
        Date : ${r.driver_date}<br>
        Prix : ${r.driver_prix} €<br>
        Réf : ${r.trip_ref}
      </p>

      ${statusText ? `<p class="mt-2 ${statusText.class}">${statusText.text}</p>` : ""}

      ${actions}
    </div>
  </div>
  `;
}

function getStatusText(status) {
  switch (status) {
    case "pending":
      return { text: "en attente", class: "text-warning" };
    case "accepted":
      return { text: "acceptée", class: "text-success" };
    case "ongoing":
      return { text: "en cours", class: "text-primary" };
    case "completed":
      return { text: "terminée", class: "text-success" };
    case "cancelled":
      return { text: "annulée", class: "text-danger" };
    default:
      return null;
  }
}
