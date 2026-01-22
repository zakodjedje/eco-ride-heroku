const API_BASE = (window.API_BASE || "/eco-ride-back").replace(/\/$/, "");

export async function initMesCovoitPage() {
  console.log("🚗 Page Mes covoit chargée");

  const container = document.getElementById("mes-covoits-list");
  container.innerHTML = "Chargement...";

  try {
    const res = await fetch(`${API_BASE}/get-my-covoits.php`, {
      method: "GET",
      credentials: "include",
    });

    const data = await res.json();
    console.log("📦 get-my-covoits:", data);

    if (!data.success) {
      container.innerHTML = `<p class="text-danger">${data.message || data.error}</p>`;
      return;
    }

    const covoits = data.covoits || [];
    if (covoits.length === 0) {
      container.innerHTML = `<p class="text-muted">Aucun covoiturage pour le moment.</p>`;
      return;
    }

    container.innerHTML = "";
    covoits.forEach((c) => {
      container.insertAdjacentHTML("beforeend", makeCard(c));
    });

  } catch (err) {
    console.error(err);
    container.innerHTML = `<p class="text-danger">Erreur réseau</p>`;
  }
}

function makeCard(c) {
  const statusText = getStatusText(c.status);

  return `
  <div class="card" style="width: 18rem;">
    <div class="card-body">
      <h5 class="card-title">${c.title || "Mon covoit"}</h5>

      <p class="card-text">
        ${c.date || ""} <br>
        départ : ${c.departure || ""} <br>
        arrivé : ${c.arrival || ""}
      </p>

      <a href="#" class="btn btn-primary">details</a>

      ${statusText ? `<p class="mt-2 ${statusText.class}">${statusText.text}</p>` : ""}
    </div>
  </div>
  `;
}

function getStatusText(status) {
  switch (status) {
    case "open":
      return { text: "ouvert", class: "text-primary" };

    case "matched":
      return { text: "en cours / matché", class: "text-warning" };

    case "cancelled":
      return { text: "course annulée", class: "text-danger" };

    case "completed":
      return { text: "terminée", class: "text-success" };

    default:
      return null;
  }
}

