// js/auth/add-trip.js
console.log("🚀 Initialisation du module add-trip.js");

const API_BASE = (window.API_BASE || "/eco-ride-back").replace(/\/$/, "");

export function loadUserVehicles() {
  console.log("📥 Chargement des véhicules utilisateur…");

  fetch(`${API_BASE}/get-user-cars.php`, {
    credentials: "include",
  })
    .then((response) => response.json())
    .then((data) => {
      console.log("📄 Véhicules récupérés :", data);

      const select = document.getElementById("trip-vehicle-select");
      if (!select) {
        console.error("❌ Le select #trip-vehicle-select est introuvable.");
        return;
      }

      select.innerHTML = "";

      const cars = data.cars || [];

      if (Array.isArray(cars) && cars.length > 0) {
        cars.forEach((car) => {
          const option = document.createElement("option");
          option.value = car.id;
          option.textContent = `${car.brand} ${car.model} (${car.immatriculation ?? car.plate ?? ""})`;
          select.appendChild(option);
        });
      } else {
        const option = document.createElement("option");
        option.textContent = "Aucun véhicule disponible";
        select.appendChild(option);
      }
    })
    .catch((err) =>
      console.error("❌ Erreur lors de la récupération des véhicules :", err)
    );
}

export function initAddTripForm() {
  console.log("📄 Initialisation du formulaire ajout de trajet");

  loadUserVehicles();

  const form = document.getElementById("form-ajout-trip");
  if (!form) {
    console.error("❌ Le formulaire #form-ajout-trip n'existe pas dans le DOM");
    return;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(form);

    fetch(`${API_BASE}/add-trip.php`, {
      method: "POST",
      body: formData,
      credentials: "include",
    })
      .then((resp) => resp.json())
      .then((data) => {
        if (data.success) {
          console.log("✅ Trajet ajouté :", data);
          alert("Trajet ajouté avec succès !");
          form.reset();
        } else {
          console.error("❌ Problème lors de l’ajout du trajet :", data.message || data.error);
          alert("❌ " + (data.message || data.error));
        }
      })
      .catch((err) =>
        console.error("❌ Erreur lors de l'ajout du trajet :", err)
      );
  });
}
