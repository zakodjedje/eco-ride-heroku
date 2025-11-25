const API_BASE = "/eco-ride-back";
function connexionForm(){
  const form = document.getElementById("form-connexion");
  if (!form) {
    console.error("❌ Formulaire de connexion introuvable !");
    return;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();


    const email = document.getElementById("EmailInput").value.trim();
    const password = document.getElementById("PasswordInput").value;

    // Préparation des données à envoyer
    const loginData = {
      email,
      password
    };
    

    // Envoi de la requête au back
  
    fetch(`${API_BASE}/verify-user.php`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(loginData)
    })
      .then(res => res.json())
      .then(data => {
        console.log("🔁 Réponse du back :", data);

        if (data.success) {
          alert("✅ Connexion réussiiiiiiiiie !");
          toggleBackUI(); // met à jour les menus/boutons selon le back_role
// éventuellement redirige vers /employer.html si back_role === 'employer'
             const userInfo = document.getElementById("user-info");
          if (userInfo) {
            userInfo.style.display = "block";
            document.getElementById("username-display").textContent = `Bienvenue, ${data.user.username}`;
          }
    showAndHideElementsForRoles(); // p
       
          
          // Redirection vers la page d'accueil
          window.location.href = "/";
        } else {
          alert("❌ " + data.message);
        }
      })
      .catch(err => {
        console.error("❌ Erreur fetch :", err);
        alert("❌ Erreur de communication avec le serveur.");
      });
  });
}
connexionForm();