console.log("📦 signin.js chargé");

// Aliases config (venues du script inline dans index.html)
const API_BASE = window.API_BASE || "/eco-ride-back";
const FRONT_BASE = window.FRONT_BASE || "";

// Le router appellera initSignin() automatiquement quand /signin est affichée
export function initSignin() {
  console.log("✅ initSignin lancé");

  const form = document.getElementById("form-connexion");
  const msg = document.getElementById("signin-msg");
  if (!form) {
    console.warn("form-connexion introuvable");
    return;
  }

  // Anti double-binding si on revient sur la page
  if (form.dataset.bound === "1") return;
  form.dataset.bound = "1";

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("EmailInput")?.value.trim() || "";
    const password = document.getElementById("PasswordInput")?.value || "";

    if (!email || !password) {
      setMsg("Email et mot de passe requis", true);
      return;
    }

    setMsg("Connexion…");

    // (optionnel) enlève l'état bootstrap erreur
    document.getElementById("EmailInput")?.classList.remove("is-invalid");
    document.getElementById("PasswordInput")?.classList.remove("is-invalid");

    try {
      const res = await fetch(`${API_BASE}/verify-user.php`, {
        method: "POST",
        credentials: "include",
        body: new URLSearchParams({ email, password }) // ✅ simple pour PHP
      });

      const raw = await res.text(); // on lit en texte pour être robuste

      // Si HTTP pas OK (404/500…)
      if (!res.ok) {
        console.error("HTTP error:", res.status, raw);
        setMsg(`Erreur serveur (HTTP ${res.status})`, true);
        return;
      }

      // On tente de parser en JSON
      let data;
      try {
        data = JSON.parse(raw);
      } catch (e) {
        console.error("Réponse non JSON (brute):", raw);
        setMsg("Erreur serveur : réponse non lisible", true);
        return;
      }

      // Echec login
      if (!data.success) {
        setMsg("Email ou mot de passe incorrect", true);

        // feedback bootstrap
        document.getElementById("EmailInput")?.classList.add("is-invalid");
        document.getElementById("PasswordInput")?.classList.add("is-invalid");
        return;
      }

      // Succès
      setMsg("Connexion réussie ✅");
      await window.toggleBackUI?.();
      location.replace(FRONT_BASE + "/");

    } catch (err) {
      console.error("Erreur fetch:", err);
      setMsg("Erreur de communication avec le serveur", true);
    }
  });

  function setMsg(t, isErr = false) {
    if (!msg) return;
    msg.textContent = t;
    msg.style.color = isErr ? "#b00" : "#666";
  }
}
