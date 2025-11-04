// Config: adapte si ton back n'est pas sur ce host/port
const API_BASE = "http://localhost:8000";

// Récupération des éléments du formulaire
const elTripRef     = document.getElementById("tripRef");
const elForm        = document.getElementById("form-avis");
const elNote        = document.getElementById("note");
const elCommentaire = document.getElementById("commentaire");
const elSubmit      = document.getElementById("avis-submit");

// (Option) Remplir tripRef depuis l'URL: ?ref=XXXX
document.addEventListener("DOMContentLoaded", () => {
  const refFromUrl = new URLSearchParams(location.search).get("ref");
  if (refFromUrl) elTripRef.value = refFromUrl;
});

// Gestion de l'envoi
elForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const tripRef = (elTripRef?.value || "").trim();
  const note = parseInt(elNote.value, 10);
  const commentaire = elCommentaire.value.trim();

  // Vérifs minimales
  if (!tripRef) { alert("Référence trajet manquante."); return; }
  if (!Number.isInteger(note) || note < 1 || note > 5) {
    alert("La note doit être un entier entre 1 et 5.");
    return;
  }

  // Désactiver le bouton pendant l'envoi
  elSubmit.disabled = true;
  elSubmit.textContent = "Envoi…";

  try {
    const body = {
      tripRef,
      note,
      commentaire,
      // Auteur provisoire (à remplacer par l'utilisateur connecté plus tard)
      author: { name: "passager", email: null }
    };

    const res = await fetch(`${API_BASE}/add-avis.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    const data = await res.json();

    if (!data.success) {
      alert("Erreur: " + (data.error || "inconnue"));
      return;
    }

    // Succès: on nettoie le champ commentaire et la note
    elCommentaire.value = "";
    elNote.value = "";
    alert("Merci ! Votre avis a bien été envoyé.");

  } catch (err) {
    console.error(err);
    alert("Erreur réseau/serveur. Réessayez plus tard.");
  } finally {
    elSubmit.disabled = false;
    elSubmit.textContent = "Envoyer";
  }
});
