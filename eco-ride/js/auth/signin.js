console.log("📦 signin.js chargé");
// Aliases config (venues du script inline dans index.html)
const API_BASE   = window.API_BASE;
const FRONT_BASE = window.FRONT_BASE;

// Le router appellera initSignin() automatiquement quand /signin est affichée
export function initSignin() {
  console.log("✅ initSignin lancé"); // juste pour vérifier
  const form = document.getElementById("form-connexion");
  const msg  = document.getElementById("signin-msg");
  if (!form) { console.warn("form-connexion introuvable"); return; }

  // Anti double-binding si on revient sur la page
  if (form.dataset.bound === "1") return;
  form.dataset.bound = "1";

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email    = document.getElementById("EmailInput")?.value.trim() || "";
    const password = document.getElementById("PasswordInput")?.value || "";

    if (!email || !password) {
      setMsg("Email et mot de passe requis", true);
      return;
    }

    setMsg("Connexion…");

    try {
      const res = await fetch(`${API_BASE}/verify-user.php`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const text = await res.text(); // on lit le texte d'abord (robuste)
      if (!res.ok) {
        // Erreur HTTP (404/500…) -> message clair
        console.error("HTTP error:", res.status, text);
        setMsg(`Erreur serveur (HTTP ${res.status})`, true);
        return;
      }

      let data;
      try { data = JSON.parse(text); }
      catch {
        console.error("Réponse non-JSON:", text);
        setMsg("Réponse invalide du serveur", true);
        return;
      }

      if (!data.success) {
        setMsg(data.message || "Identifiants incorrects", true);
        return;
      }

      // Succès : met à jour l’UI via le helper global puis redirige
      await window.toggleBackUI?.();
      location.replace(FRONT_BASE + "/"); // << important pour Heroku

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
