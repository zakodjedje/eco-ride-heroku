const API_BACK = "http://localhost:8000";
let tripRef = null;

const $ = s => document.querySelector(s);
const msg = t => $("#sim-msg").textContent = t;

document.addEventListener("DOMContentLoaded", () => {
  $("#btnMatch").addEventListener("click", doMatch);
  $("#btnAccept").addEventListener("click", () => setStatus("accepted"));
  $("#btnStart").addEventListener("click",  () => setStatus("ongoing"));
  $("#btnEnd").addEventListener("click",    () => setStatus("completed"));
});

async function doMatch() {
  const riderId = parseInt($("#riderTripId").value || "0", 10);
  if (!riderId) { msg("⚠️ rider_trip_id manquant"); return; }

  try {
    const res = await fetch(`${API_BACK}/match.php`, {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ rider_trip_id: riderId })
    });
    const data = await res.json();
    if (!data.success) { msg("❌ " + (data.error || "match échoué")); return; }

    tripRef = data.tripRef;
    msg("✅ match OK, tripRef = " + tripRef);
    $("#btnAccept").disabled = false;

  } catch(e) { console.error(e); msg("❌ erreur réseau"); }
}

async function setStatus(status) {
  if (!tripRef) { msg("⚠️ Pas de tripRef — fais d'abord le match"); return; }

  try {
    const res = await fetch(`${API_BACK}/reservation-status.php`, {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ tripRef, status })
    });
    const data = await res.json();
    if (!data.success) { msg("❌ " + (data.error || "maj status échouée")); return; }

    msg("✅ status = " + status);

    if (status === "accepted") $("#btnStart").disabled = false;
    if (status === "ongoing")  $("#btnEnd").disabled   = false;
    if (status === "completed") {
      // rediriger vers la page avis existante
      location.href = `/avis?ref=${encodeURIComponent(tripRef)}`;
    }
  } catch(e) { console.error(e); msg("❌ erreur réseau"); }
}
