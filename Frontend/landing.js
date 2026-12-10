import { loadComponents } from "./logo/logo.js";
import { register, login } from "./data.js"
loadComponents();
const registerB = document.getElementById("registerB");
registerB.addEventListener("click", async () => {
  const name = document.getElementById("registerName").value.trim().toLowerCase();
  const mail = document.getElementById("registerMail").value.trim().toLowerCase();
  const hashPassword = document.getElementById("registerPass").value;
	try {
  	const response = await register(name, mail, hashPassword);
    if(response.message === "Account registered successfully") {
      showSuccessModal();
      document.getElementById("registerName").value = "";
      document.getElementById("registerMail").value = "";
      document.getElementById("registerPass").value = "";
    } else {
      alert(response.message);
    }
	} catch (error) {
    alert(error.message);
  }
});
//Login
const loginB = document.getElementById("loginB");
const incorrectTest = document.querySelector(".incorrect");
loginB.addEventListener("click", async () => {
  const name = document.getElementById("loginName").value.trim().toLowerCase();
  const password  = document.getElementById("loginPass").value;
	try {
    const response = await login(name, password);
		if(response === "Login successful") {
      window.location.href = "main.html";
    } else {
      incorrectTest.textContent = response;
    }
	} catch (error) {
		console.log(error);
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
//Section transition
const roadmap = document.querySelector(".roadmapSection");
const accountSection = document.querySelector(".accountSection");
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if(entry.isIntersecting) {
      accountSection.classList.add("visible");
      roadmap.classList.add("fadeout")
    } else {
      accountSection.classList.remove("visible");
      roadmap.classList.remove("fadeout");
    }
  });
}, {
  threshold: 0.3
});
observer.observe(accountSection);

const successModal = document.querySelector("#successModal");
document.querySelector("#successContinue").addEventListener("click", hideSuccessModal);
function showSuccessModal() {
  successModal.classList.remove("hidden");
  requestAnimationFrame(() => {
    successModal.classList.add("visible");
  });
}
function hideSuccessModal() {
  successModal.classList.remove("visible");
  setTimeout(() => {
    successModal.classList.add("hidden");
  }, 300);
}
//Password check
const passwordBox = document.getElementById("registerPass");
const tick = "images/tick.png";
const wrong = "images/cancel.svg";
passwordBox.addEventListener('input', () => {
  if(passwordBox.value.length >= 8) {
    document.getElementById("length").src = tick;
  } else {
    document.getElementById("length").src = wrong
  }
  if(/[A-Z]/.test(passwordBox.value)) {
    document.getElementById("capital").src = tick;
  } else {
    document.getElementById("capital").src = wrong;
  }
  if(/\d/.test(passwordBox.value)) {
    document.getElementById("number").src = tick;
  } else {
    document.getElementById("number").src = wrong;
  }
  if(/[^a-zA-Z0-9]/.test(passwordBox.value)) {
    document.getElementById("special").src = tick;
  } else {
    document.getElementById("special").src = wrong;
  }
});