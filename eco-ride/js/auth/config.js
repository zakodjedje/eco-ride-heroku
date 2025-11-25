/* =============================
   eco-ride/config.js
   ============================= */

// Local vs prod
const IS_LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);

// FRONT (index.html, pages/, js/, Router/)
window.FRONT_BASE = "/eco-ride";   // garde /eco-ride si tu ouvres /eco-ride/index.html en local

// API (endpoints PHP)
window.API_BASE = IS_LOCAL ? "http://localhost:8000" : "/eco-ride-back";

// Log de contrôle
console.log("[config] FRONT_BASE:", window.FRONT_BASE, "API_BASE:", window.API_BASE);
