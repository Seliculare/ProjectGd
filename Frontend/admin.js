import { players, currentPlayer, loadMe, loadPlayers, saveAllPlayers } from "./data.js";
import { list, loadLevels } from "./data.js";
import { weeklyLevels, loadWeekly, saveWeekly } from "./data.js";
await loadLevels();
await loadWeekly();
await loadMe();
await loadPlayers();
let playerId = players.findIndex(user => user.name === currentPlayer.name);
const navButtons = document.querySelectorAll(".navButton");
/*Buttons*/
document.getElementById("initial").classList.add("active");
document.getElementById("dashboard").style.display = "flex";
navButtons.forEach((element) => {
  element.addEventListener('click', () => {
    navButtons.forEach((button) => {
        button.classList.remove("active");
    });
    element.classList.add("active");
  });
});
document.querySelectorAll(".navButton").forEach(element => {
  element.addEventListener('click', () => {
    document.querySelectorAll(".content").forEach(content => {
      content.style.display = "none";
    });
    const keyword = element.textContent.toLowerCase().split(" ")[0];
    const toDisplay = document.querySelector(`.${keyword}`);
    toDisplay.style.display = "flex";
  });
});
/*Dashboard*/
//Pending submissions
const pendingSubmissions = document.getElementById("pendingSubmissions");
//Total players
const totalPlayers = document.getElementById("totalPlayers");
totalPlayers.textContent = players.length;
//Unread messages
//Published levels
const publishedLevels = document.getElementById("publishedLevels");
publishedLevels.textContent = list.length;
/*Pending Records*/
//Sorting records by date
function sortRecords() {
  pendingRecords.sort((a, b) => {
    a.date - b.date;
  });
}
const pendingBox = document.querySelector(".pendingRecords");
let pendingRecords = [];
function calculatePending() {
  pendingRecords = [];
  players.forEach(player => {
    player.pending.map(element => {
      if(element.status === "pending") {
        const name = player.name.charAt(0).toUpperCase() + player.name.slice(1);
        const level = element.name;
        const date = new Date(element.date);
        const proof = element.proof;
        const status = element.status;
        const type = element.type;
        pendingRecords.push({player: name, name: level, date: date, proof: proof, status: status, type: type});
      }
    });
  });
  sortRecords();
}
//Displaying pending list
function displayPending() {
  calculatePending()
  pendingSubmissions.textContent = pendingRecords.length;
    pendingBox.replaceChildren();
    if(pendingRecords.length < 1) {
      const pendingEmpty = document.createElement("div");
      pendingEmpty.textContent = "No records to display :D";
      pendingEmpty.classList.add("empty");
      pendingBox.appendChild(pendingEmpty);
      return;
    }
    pendingRecords.forEach((record) => {
        const holder = players.findIndex(player => player.name === record.player.toLowerCase());
      //Record box
        const pendingRecord = document.createElement("div");
        pendingRecord.classList.add("pendingRecord");
      //Record header
        const pendingTop = document.createElement("div");
        pendingTop.classList.add("pendingTop");
        const pendingPlayer = document.createElement("div");
        pendingPlayer.classList.add("pendingPlayer");
      //Level name
        const level = document.createElement("h1");
        level.textContent = record.name;
      //Player name
        const player = document.createElement("p");
        player.textContent = `Player: ${record.player}`;
      //Record status
        const status = document.createElement("p");
        status.classList.add("pendingStatus");
        status.textContent = "Pending";
        pendingPlayer.appendChild(level);
        pendingPlayer.appendChild(player);
        pendingTop.appendChild(pendingPlayer);
        pendingTop.appendChild(status);
        const pendingContent = document.createElement("div");
        pendingContent.classList.add("pendingContent");
      //Proof IMG
        const pendingIMG = document.createElement("div");
        pendingIMG.classList.add("pendingIMG");
        const proofImage = document.createElement("img");
        proofImage.src = `http://localhost:3000${record.proof}`;
        pendingIMG.appendChild(proofImage);
      //Text to player
        const pendingResponse = document.createElement("input");
        pendingResponse.classList.add("pendingResponse");
        pendingResponse.type = "text";
        pendingResponse.placeholder = "Send a comment";
      //Buttons
        const pendingButtons = document.createElement("div");
        pendingButtons.classList.add("pendingButtons");
        const approve = document.createElement("button");
        approve.classList.add("approve");
        approve.textContent = "Approve";
        approve.addEventListener('click', async() => {
          record.status = "approved";
          players[holder].complete.push(record);
          const pendingIndex = players[holder].pending.findIndex(request => request.name === record.name);
          players[holder].pending[pendingIndex].status = "approved";
          players[holder].pending[pendingIndex].messages = pendingResponse.value;
          await saveAllPlayers();
          displayPending();
        });
        const reject = document.createElement("button");
        reject.classList.add("reject");
        reject.textContent = "Reject";
        reject.addEventListener('click', async() => {
          const pendingIndex = players[holder].pending.findIndex(request => request.name === record.name);
          players[holder].pending[pendingIndex].status = "rejected";
          players[holder].pending[pendingIndex].messages = pendingResponse.value;
          await saveAllPlayers();
          displayPending();
        });
        pendingButtons.appendChild(approve);
        pendingButtons.appendChild(reject);
        pendingContent.appendChild(pendingIMG);
        pendingContent.appendChild(pendingResponse);
        pendingContent.appendChild(pendingButtons);
        pendingRecord.appendChild(pendingTop);
        pendingRecord.appendChild(pendingContent);
        pendingBox.appendChild(pendingRecord);
    });
}
displayPending();
/*Weekly levels*/
//Buttons
let thisWeek = true;
//Properties to be changed into dates
function addDays(days) {
  const now = Date.now();
  const future = now + days * 24 * 60 * 60 * 1000;
  return new Date(future).toISOString();
}
const switchingB = document.querySelectorAll(".switchB");
switchingB.forEach((button, index) => {
  button.addEventListener('click', () => {
    switchingB.forEach(element => {
      if (index === 1) {
        button.style.setProperty("--origin", "left");
      }
      element.classList.toggle("switchingActive");
    });
    thisWeek = !thisWeek;
  });
});
const addWeeklyB = document.getElementById("addWeek");
addWeeklyB.addEventListener('click', async () => {
  const selectedWeek = weeklyLevels[thisWeek ? "thisWeek" : "nextWeek"];
  if(selectedWeek.length < 3) {
    const newLevel = {};
    newLevel.name = document.getElementById("levelName").value;
    newLevel.creator = document.getElementById("levelCreator").value;
    newLevel.difficulty = document.getElementById("levelDifficulty").value;
    newLevel.link = document.getElementById("levelLink");
    newLevel.type = "weekly";
    weeklyLevels[thisWeek ? "thisWeek" : "nextWeek"].push(newLevel);
    displayWeeklyLevels();
    await saveWeekly(weeklyLevels);
  }
})
//Display
function displayWeeklyLevels() {
  const thisWeekBox = document.querySelector(".currentList");
  const nextWeekBox = document.querySelector(".nextList");
  createList(thisWeekBox, "thisWeek");
  createList(nextWeekBox, "nextWeek");
  document.querySelectorAll(".removeLevel").forEach((button) => {
    button.addEventListener('click', () => {
      const levelBox = button.closest(".levelBox");
      deleteLevel(levelBox, button);
    });
  });
}
function createList(listBox, selectedWeek) {
  let count = 0;
  listBox.innerHTML = weeklyLevels[selectedWeek].map((element, index) => {
    count++;
    return `<div class="levelBox">
      <div class="levelHeader">
        <h1>${element.name}</h1>
        <p>${element.difficulty}</p>
      </div>
      <p class="levelCreator">Creator: ${element.creator}</p>
      <div class="linkAndButton">
        <p class="levelLink">${element.link}]</p>
        <button data-week="${selectedWeek}" data-index="${index}" class="removeLevel">Remove</button>
      </div>
    </div>`;
  }).join("");
  while(count < 3) {
    count++;
    const emptyBox = document.createElement("div");
    emptyBox.classList.add("emptySlot");
    const emptyImage = document.createElement("p");
    emptyImage.textContent = "+";
    const emptySlot = document.createElement("p");
    emptySlot.textContent = "Empty slot";
    emptyBox.appendChild(emptyImage);
    emptyBox.appendChild(emptySlot);
    listBox.appendChild(emptyBox);
  }
  updateCount();
}
async function deleteLevel(levelBox, buttonData) {
  levelBox.classList.add("deleteLevel");
  let counter = 0;
  const interval = setInterval(() => {
    createPixels(levelBox);
    counter++;
    if(counter >= 50) {
      clearInterval(interval);
    }
  }, 10);
  setTimeout(async () => {
    levelBox.remove();
    const week = buttonData.dataset.week;
    const index = buttonData.dataset.index;
    weeklyLevels[week].splice(index, 1);
    updateCount();
    await saveWeekly(weeklyLevels);
  }, 1000);
}
export function createPixels(levelBox) {
  const colors = ["#45D9F5", "#1685D5", "#F1F7FF"];
  const pixel = document.createElement("div");
  pixel.classList.add("pixel");
  const size = `${Math.random() * 5 + 4}px`;
  pixel.style.width = size;
  pixel.style.height = size;
  pixel.style.background = colors[Math.floor(Math.random() * colors.length)];
  pixel.style.left = `${Math.random() * levelBox.offsetWidth}px`;
  pixel.style.top = `${levelBox.offsetHeight / 2 + (Math.random() * 40 - 20)}px`;
  //Randomizing endpoint
  pixel.style.setProperty("--x", `${Math.random() * 150 + 30}px`);
  pixel.style.setProperty("--y", `${Math.random() * 120 - 60}px`);
  pixel.style.setProperty("--rotation", `${Math.random() * 360}deg`);
  pixel.style.setProperty("--scale", `${0.9 + Math.random() * 0.1}`);

  levelBox.appendChild(pixel);
  pixel.addEventListener('animationend', () => pixel.remove());
}
function updateCount() {
  document.getElementById("currentWeekCount").textContent = `${weeklyLevels.thisWeek.length}/3`;
  document.getElementById("nextWeekCount").textContent = `${weeklyLevels.nextWeek.length}/3`;
}
displayWeeklyLevels();
/*Users tab*/
document.getElementById("userCount").textContent = players.length;
//Active users within the last 14 days
const fourteenDaysAgo = new Date();
fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
let activeUsers = 0;
players.forEach(player => {
  if(player.complete.some(completion => new Date(completion.date) >= fourteenDaysAgo)) {
    activeUsers++
  }
});
document.getElementById("activeCount").textContent = activeUsers;
//Banned users
let bannedUsers = 0;
players.forEach(player => {
  if(player.banned === true) {
    bannedUsers++;
  }
});
document.getElementById("bannedCount").textContent = bannedUsers;
//Search
