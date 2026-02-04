
console.log('🚗 Initialisation du module addCar.js');

export function initAddCarForm() {
  console.log('Initialisation du formulaire ajout de véhicule');

  const form = document.querySelector('#form-ajout-car');
  if (!form) {
    console.error('❌ Le formulaire #form-ajout-car n\'existe pas dans le DOM');
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const formData = new FormData(form);
    try {
      
      const response = await fetch(`${API_BASE}/add-car.php`, {
        
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      const result = await response.json();
      console.log('✅ Réponse addCar :', result);
      alert('Véhicule ajouté avec succès !');
      form.reset();
    } catch (error) {
      console.error('❌ Erreur lors de l\'ajout de la voiture :', error);
    }
  });
}

