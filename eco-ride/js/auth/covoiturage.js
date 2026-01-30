export function initCovoiturage() {
  console.log("✅ JS covoiturage initialisé");

  const form = document.getElementById("form-covoiturage");
  const msg  = document.getElementById("covoit-msg");

  if (!form) {
    console.error("❌ Formulaire non trouvé !");
    return;
  }

  const btnPublish = document.getElementById("btn-publier-demande");
  if (!btnPublish) {
    console.error("❌ Bouton publier non trouvé !");
    return;
  }

  btnPublish.addEventListener("click", async (e) => {
    e.preventDefault();

    const role = document.getElementById("role").value;
    const depart = document.getElementById("PseudoInput").value.trim();
    const arrivee = document.getElementById("arrivéInput").value.trim();
    const date = document.getElementById("dateInput").value;
    const prix = document.getElementById("prixInput").value.trim();

    const dateHeure = date ? (date.replace("T", " ") + ":00") : "";

    if (!depart || !arrivee || !dateHeure) {
      if (msg) msg.textContent = "❌ Remplis départ, arrivée, date et heure.";
      return;
    }

    if (msg) msg.textContent = "Envoi…";

    try {
      const fd = new FormData();
      fd.append("role", role);
      fd.append("depart", depart);
      fd.append("arrivee", arrivee);
      fd.append("date_heure", dateHeure);
      fd.append("prix", prix);

      console.log("📦 Envoi trip :", Object.fromEntries(fd.entries()));

      const res = await fetch(`${API_BASE}/add-trip.php`, {
        method: "POST",
        credentials: "include",
        body: fd
      });

      const data = await res.json().catch(() => null);
      console.log("STATUS:", res.status);
      console.log("BODY:", data);

console.log("matched value =", data?.matched, "type =", typeof data?.matched);


      // 1) erreurs HTTP d'abord
      if (!res.ok) {
        if (msg) msg.textContent = "❌ " + (data?.message || "Erreur " + res.status);
        return;
      }

      // 2) pas connecté
      if (data?.notConnected) {
        window.location.href = data.redirect || "/signin";
        return;
      }

      // 3) succès applicatif
      if (!data?.success) {
        if (msg) msg.textContent = "❌ " + (data?.message || data?.error || "Erreur");
        return;
      }

      // 4) affichage final (match ou pas)
      if (data.matched) {
        
          msg.textContent = "✅ Match trouvé ! Redirection…";
        setTimeout(() => {
        window.location.hash = "#/mesCovoits";
        }, 1200);
        return;
      } else {
        if (msg) msg.textContent = "✅ Demande publiée.";
      }

      form.reset();

    } catch (err) {
      console.error(err);
      if (msg) msg.textContent = "❌ Erreur réseau";
    }
  });
}
