import { currentPlayer, loadMe, loadPlayers, savePlayer, changePassword, logout } from "./data.js";
import { achievements, achievementCheck } from "./subpages/achievements.js";
await loadMe();
await loadPlayers();
//Box 1
document.getElementById("name").textContent = currentPlayer.name.charAt(0).toUpperCase() + currentPlayer.name.slice(1);
document.getElementById("creationDate").textContent = new Date(currentPlayer.registerDate).toLocaleDateString("pl-PL");
document.getElementById("permissions").textContent = currentPlayer.permissions.charAt(0).toUpperCase() + currentPlayer.permissions.slice(1);
const weekly = currentPlayer.complete.filter(completion => completion.type === "weekly");
document.getElementById("weekly").textContent = weekly.length;
//Box 2
async function checkAchievements() {
  achievementCheck(currentPlayer);
  await savePlayer();
}
checkAchievements();
//progress bar for achievements
const achievementCount = achievements.length;
const playerAchievementCount = currentPlayer.achievements.length;
const progressBar = document.getElementById("achievementProgress");
progressBar.max = achievementCount;
progressBar.value = playerAchievementCount;
document.getElementById("achievementCount").textContent = `${playerAchievementCount} / ${achievementCount}`
//Recently unlocked achievements
const sevenDaysAgo = new Date();
sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
const recentAchievements = currentPlayer.achievements.filter(item => {
  return new Date(item.date) > sevenDaysAgo;
});
document.getElementById("recentAchievements").textContent = `${recentAchievements.length} recently unlocked`;
//Achievements modal window
const achievementsModal = document.getElementById("achievementSwiper");
const swiper = new Swiper(".achievementSwiper", {
    effect: "coverflow",
    grabCursor: true,
    centeredSlides: true,
    observer: true,
    observeParents: true,
    slidesPerView: "auto",
    coverflowEffect: {
        rotate: 30,
        stretch: 20,
        depth: 80,
        modifier: 1,
        slideShadows: false
    },
    pagination: {
    el: ".swiper-pagination",
    clickable: true
  }
});
document.getElementById("viewAchievements").addEventListener('click', () => {
  achievementsModal.showModal();
  requestAnimationFrame(() => {
        swiper.update();
        swiper.slideTo(swiper.activeIndex, 0);
    });
});
const closeButton = document.getElementById("closeAchievements");
closeButton.addEventListener("click", () => {
    achievementsModal.close();
});
const achievementBox = document.querySelector(".swiper-wrapper");
achievementBox.innerHTML = achievements.map(achievement => {
  const isUnlocked = currentPlayer.achievements.find(item => item.name === achievement.name);
  return `<div class="swiper-slide">
    <div class="achievementCard ${isUnlocked ? "unlocked" : "locked"}">
      <div class="achievementIcon">
        <img src="${achievement.img}">
      </div>
      <h1>${achievement.name}</h1>
      <h2>${achievement.description}</h2>
      <p>${isUnlocked ? new Date(isUnlocked.date).toLocaleDateString("pl-PL") : "Locked"}</p>
    </div>
  </div>`
}).join("");
//Box 3
document.getElementById("change").addEventListener('click', async() => {
  const oldPassword = document.getElementById("currentPass");
  const newPassword = document.getElementById("newPass");
  const confirmPassword = document.getElementById("confirmPass");
  if(currentPlayer.password === oldPassword.value) {
    if(newPassword.value === confirmPassword.value) {
      try {
        await changePassword(String(oldPassword), String(newPassword));
        oldPassword.value = "";
        newPassword.value = "";
        confirmPassword.value = "";
      } catch(err) {
        console.log(err);
      }
    } else {
      alert("New password doesn't match!")
      confirmPassword.value = "";
    }
  } else {
    alert("Incorrect old password!");
    oldPassword.value = "";
    newPassword.value = "";
  }
});
//Box 5
const completeBox = document.querySelector(".completeBox");
completeBox.innerHTML = currentPlayer.complete.map((level) => {
  return `<span>${level.name}</span>`
}).join(", ");
const completions = currentPlayer.complete;
let text = "levels";
if(completions.length === 1) {
  text = "level";
}
document.getElementById("count").textContent = `${completions.length} ${text} `;
//Box 6
const messageModal = document.getElementById("messageModal");
const moderatorMessage = document.getElementById("moderatorMessage");
const closeMessageModal = document.querySelector(".closeMessageModal");
closeMessageModal.addEventListener("click", () => {
    messageModal.close();
});

const pendingBox = document.getElementById("pendingLevels");
function displayPending() {
  pendingBox.innerHTML = "";
  const pendingAll = currentPlayer.pending.reduce((total, player) => {
    const plus = player.status === "pending" ? 1 : 0;
    return total + plus;
  }, 0);
  document.getElementById("pendingCount").innerHTML = `${pendingAll} waiting`;
  currentPlayer.pending.forEach((completion, index) => {
    // Główny kontener
    const level = document.createElement("div");
    level.classList.add("pendingLevel");
    // Sekcja tytułu
    const title = document.createElement("div");
    title.classList.add("pendingLevelTitle");
    // Przycisk X
    const removeButton = document.createElement("button");
    removeButton.textContent = "X";
    removeButton.addEventListener('click', async() => {
      currentPlayer.pending.splice(index, 1);
      await savePlayer(currentPlayer);
      await loadMe();
      displayPending();
    });
    // Nazwa poziomu
    const name = document.createElement("h1");
    name.textContent = completion.name;
    // Data zgłoszenia
    const date = document.createElement("p");
    date.textContent = `Submitted ${new Date(completion.date).toLocaleDateString("en-GB")}`;
    // Status
    const status = document.createElement("button");
    status.classList.add("messageButton");
    switch(completion.status) {
      case "pending":
        status.classList.add("pendingStatus");
        status.innerHTML = `<abbr title="Click to see the message">Pending</abbr>`;
        break;
      case "rejected":
        status.classList.add("rejectedStatus");
        status.innerHTML = `<abbr title="Click to see the message">Rejected</abbr>`;
        break;
      case "approved":
        status.classList.add("acceptedStatus");
        status.innerHTML = `<abbr title="Click to see the message">Accepted</abbr>`;
        break;
    }
    status.addEventListener('click', () => {
      moderatorMessage.textContent = completion.messages || "No message from moderator.";
      messageModal.showModal();
    });
    // Separator
    const division = document.createElement("div");
    division.classList.add("division");
    // Budowanie struktury
    title.appendChild(removeButton);
    title.appendChild(name);
    title.appendChild(date);
    level.appendChild(title);
    level.appendChild(status);
    pendingBox.appendChild(level);
    if (index === currentPlayer.pending.length)pendingBox.appendChild(division);
  });
}
displayPending();
//Logout
document.getElementById("logoutB").addEventListener('click', async() => {
  try {
    await logout();
    window.location.href = "landing.html";
  } catch (err) {
    console.log("Servers are down :/")
  }
})