const ADMIN_SESSION_KEY = "live_importadora_admin_session";

if (localStorage.getItem(ADMIN_SESSION_KEY) === "true") {
  window.location.href = "admin.html";
}

const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();

  if (username === "admin" && password === "1234") {
    localStorage.setItem(ADMIN_SESSION_KEY, "true");
    window.location.href = "admin.html";
  } else {
    loginError.textContent = "Usuario o contraseña incorrectos.";
  }
});