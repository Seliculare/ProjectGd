import { loadComponents } from "./logo.js";
let playerId = Number(sessionStorage.getItem("playerId"));

async function loadNavbar(){
  const response = await fetch("/Frontend/logo/navbar.html");
  const navbar = await response.text();

  document.querySelector(".navbar").innerHTML = navbar;

  loadComponents();
  const profileLink = document.getElementById("switch");

  profileLink.href = `/Frontend/profile.html?id=${playerId}`;
}
loadNavbar();