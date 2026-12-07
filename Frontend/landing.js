import { loadComponents } from "./logo/logo.js";
import { register, login } from "./data.js"
loadComponents();
const registerB = document.getElementById("registerB");
registerB.addEventListener("click", async () => {
  const name = document.getElementById("registerName").value.trim().toLowerCase();
  const mail = document.getElementById("registerMail").value.trim().toLowerCase();
  const hashPassword = document.getElementById("registerPass").value;
	try {
  	await register(name, mail, hashPassword);
		alert("Account registered! You can login!");
		document.getElementById("registerName").value = "";
    document.getElementById("registerMail").value = "";
    document.getElementById("registerPass").value = "";
	} catch (error) {
    alert(error.message);
  }
});
//Login
const loginB = document.getElementById("loginB");
loginB.addEventListener("click", async () => {
  const name = document.getElementById("loginName").value.trim().toLowerCase();
  const password  = document.getElementById("loginPass").value;
	try {
    await login(name, password);
		window.location.href = "main.html";
	} catch (error) {
    const incorrectTest = document.querySelector(".incorrect");
		if (!incorrectTest && password !== "") {
      const incorrect = document.createElement("p");
      incorrect.classList.add("incorrect");
      incorrect.textContent = error.message;
      document.getElementById("forIncorrect").appendChild(incorrect);
    }
  }
});
//Toggle login/register
document.querySelector(".account").addEventListener("click", (event) => {
    const button = event.currentTarget;
    document.querySelectorAll(".modeButton").forEach(element => {
        element.classList.toggle("active");
    });
    button.classList.toggle("loginSelected");
    document.querySelectorAll(".loaded").forEach(div => {
        div.classList.toggle("hidden");
    });
});