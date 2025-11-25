/* =============================
   eco-ride/config.js
   ============================= */

// Détection simple local vs prod Heroku
const IS_LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);

// [AJOUT] FRONT (où se trouvent index.html, pages/, js/, Router/)
window.FRONT_BASE = "/eco-ride"; // identique local & prod si tu ouvres /eco-ride/index.html

// [AJOUT] API (endpoints PHP)
window.API_BASE = IS_LOCAL ? "http://localhost:8000" : "/eco-ride-back";

// (option) petit log
console.log("[config] FRONT_BASE:", window.FRONT_BASE, "API_BASE:", window.API_BASE);
