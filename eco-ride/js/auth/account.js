// js/auth/account.js
const API_BASE = "/eco-ride-back";

import { initAddCarForm } from './addCar.js';
import { initAddTripForm, loadUserVehicles } from './add-trip.js';

export async function initAccountPage() {
  console.log('🔧 Initialisation de la page mon compte');

  // ✅ 1) Vérifie la session AVANT
  const res = await fetch(`${API_BASE}/session-user.php`, { credentials: "include" });
  const session = await res.json();

  if (!session.connected) {
    location.href = "/eco-ride/signin";
    return;
  }

  // ✅ 2) Init forms
  initAddCarForm();
  initAddTripForm();

  // ✅ 3) Charger les véhicules dans le select
  loadUserVehicles();

  // ✅ 4) Charger et afficher les véhicules dans la liste "mes véhicules"
  fetch(`${API_BASE}/get-user-cars.php`, {
    credentials: 'include'
  })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        populateUserVehiclesList(data.cars);
      } else {
        console.warn(data.message);
      }
    })
    .catch(err => console.error('Erreur lors du chargement des véhicules :', err));
}

function populateUserVehiclesList(cars) {
  const container = document.querySelector('.list-group');

  // ✅ sécurité si l’élément n’existe pas
  if (!container) return;

  container.querySelectorAll('a.list-group-item').forEach(item => item.remove());

  if (Array.isArray(cars) && cars.length > 0) {
    cars.forEach((car, index) => {
      const item = document.createElement('a');
      item.href = '#';
      item.className = 'list-group-item list-group-item-action' + (index === 0 ? ' active' : '');
      item.textContent = `${car.brand} ${car.model}`;
      container.appendChild(item);
    });
  } else {
    const item = document.createElement('p');
    item.className = 'text-muted';
    item.textContent = 'Aucun véhicule enregistré.';
    container.appendChild(item);
  }
}
