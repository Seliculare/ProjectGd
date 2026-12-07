import { players, currentPlayer, loadMe, loadPlayers, savePlayer, saveAllPlayers } from "./data.js";
import { list, loadLevels, saveLevels } from "./data.js";
import { archive, loadArchive, saveArchive } from "./data.js";
import { weeklyLevels, loadWeekly } from "./data.js";
await loadLevels();
await loadArchive();
await loadWeekly();
await loadMe();
await loadPlayers();
console.log(currentPlayer);
//await loadWeekly();
let playerId = players.findIndex(user => user.name === currentPlayer.name);
let weeklyActive = false;
//Submit modal
const modal = document.getElementById("completionModal");
const closeModal = document.getElementById("closeModal");
//Calculate points
function calculatePoints(index) {
	return Math.round(250 * 0.93 ** index);
}
loadList(list, "demon");
//Adding new level button
function saveRankHistory(difficulty) {
    let startingIndex = countAbove(difficulty) + 1;
    const date = new Date().toISOString();

    while (startingIndex < list.length) {
        list[startingIndex].rankHistory.push({
            date,
            rank: startingIndex + 1
        });
        startingIndex++;
    }
}
function countAbove(difficulty) {
    return list.filter(
        level => Number(level.difficulty) > Number(difficulty)
    ).length;
}
document.getElementById("add").addEventListener('click', async () => {
	const difficulty = document.getElementById("difficulty").value;
	const newLevel = {
		name: document.getElementById("name").value,
		difficulty: difficulty,
		link: document.getElementById("link").value,
		creator: document.getElementById("creator").value,
		skills: {
			ship: document.getElementById("ship").value,
			wave: document.getElementById("wave").value,
			flow: document.getElementById("flow").value,
			timings: document.getElementById("timings").value
		},
		date: new Date().toISOString(),
		type: "demon",
		rankHistory: [{
			date: new Date().toISOString(),
			rank: countAbove(difficulty)
		}]
	};
	if(currentPlayer.permissions === "admin") {
		list.push(newLevel);
		saveRankHistory(difficulty);	
		sortList();
		loadList(list, "demon");
		await saveLevels();
		["name", "difficulty", "link", "creator"].forEach(id => {
			document.getElementById(id).value = "";
		});
	}
});
//Sorting levels by difficulty after new level is added
function sortList() {
 	list.sort((a, b) => {return b.difficulty - a.difficulty})
};
//Level status for player
function getLevelStatus(level) {
	if(currentPlayer.complete.some(entry => entry.name === level.name)) {
		return "completed";
	}
	if(currentPlayer.pending.some(entry => entry.name === level.name)) {
		return "pending";
	}
	return "not";
}
//Rendering the HTML
function renderLevel(level, index) {
	const status = getLevelStatus(level);
	const link = getYtImg(level.link);
	const isAdmin = currentPlayer.permissions === "admin";
	if(level.type === "demon") {
		return `<div class="levelBox" style="--i: ${index}">
			<div class="rank">#${index + 1}</div>
				<div class="title">
					<p class="enterLevel" href="./subpages/level.html?id=${index}">
						<span class="difficulty" data-index="${index}">${level.difficulty}</span> - <a href="./subpages/level.html?id=${index}"><abbr title="${level.creator}">${level.name}</abbr></a>
					</p>
					<div class="skills">
					<div class="skill ship">SH ${level.skills.ship}</div>
					<div class="skill wave">WV ${level.skills.wave}</div>
					<div class="skill timing">TM ${level.skills.timings}</div>
					<div class="skill flow">FL ${level.skills.flow}</div>
				</div>
				<p><img src="images/star.png">${calculatePoints(index)} points</p>
			</div>
				<a href="${level.link}" class="yt-video">
					<img src="${link}">
				</a>
				<button data-index="${index}" class="win ${status}"></button>
				${isAdmin ? '<button class="delete"><img src="images/trash.svg"></button>' : ''}
		</div>`;
	}
	return `<div class="levelBox weekBox" style="--i: ${index}">
		<div class="rank">#${index + 1}</div>
		<div class="title weekTitle">
			<p class="enterLevel">
				<span class="difficulty" data-index="${index}">${level.difficulty}</span> - <abbr title="${level.creator}">${level.name}</abbr>
			</p>
			<a href=${level.link} class="yt-video"><img src="${link}"></a>
			<button data-index="${index}" class="win ${status}"></button>
		</div>
	</div>`;
}
//Loading the list on page
function loadList(array, arrayType) {
	sortList();
	document.getElementById("count").innerHTML = `${array.length} levels`;
 	document.getElementById("listItem").innerHTML =
  	array.map((level, index) => 
			renderLevel(level, index)).join("");
		if(arrayType === "demon") {
			document.querySelectorAll(".delete").forEach((element, index) => {
				element.addEventListener('click', () => {
					openArchiveDialog(array[index].name);
				});
			});
			if(currentPlayer.permissions === "admin") {
				addModifier();
			}
		}
	addModal(array);
}
//YT link to img
function getYtImg(link) {
  if (!link) return "";
  try {
  	const fromImg = new URL(link);
    const address = fromImg.hostname === "youtu.be"
      ? fromImg.pathname.slice(1)
      : fromImg.searchParams.get("v");
		if (!address) return "";
    return `https://img.youtube.com/vi/${address}/maxresdefault.jpg`;
  } catch (error) {
    console.log("Invalid URL:", link);
    return "";
  }
}
//Modifing level dificulty
function rankHistoryOnModify() {
    // Zapamiętujemy poprzednie pozycje
    const oldPositions = new Map();
    list.forEach((level, index) => {
        oldPositions.set(level.name, index);
    });
    // Sortujemy listę według nowych trudności
    sortList();
    const date = new Date().toISOString();
    // Sprawdzamy pozycję każdego poziomu
    list.forEach((level, newIndex) => {
        const oldIndex = oldPositions.get(level.name);
        // Zapisujemy tylko rzeczywiste zmiany pozycji
        if (oldIndex !== newIndex) {
            level.rankHistory.push({
                date: date,
                rank: newIndex
            });
        }
    });
    loadList(list, "demon");
}
function addModifier(){
	document.querySelectorAll(".difficulty").forEach(element => {
		element.addEventListener('click', () => {
			const levelIndex = Number(element.dataset.index);
			const level = list[levelIndex];
			const inputField = document.createElement("input");
			inputField.type = "text";
			inputField.value = level.difficulty;
			inputField.classList.add("difficultyInput");
			element.replaceWith(inputField);
			inputField.focus();
			inputField.addEventListener("keydown", async event => {
				if(event.key === "Enter") {
					const newDifficulty = inputField.value;
					level.difficulty = newDifficulty;
					rankHistoryOnModify();
					inputField.replaceWith(element);
					element.innerHTML = newDifficulty;
					await saveLevels();
				}
			});
		});
	});
}
//Difficulty sliders animated
document.querySelectorAll(".sets").forEach(slider => {
	const sliderSpan = slider.previousElementSibling.querySelector(".skillValue");
	function updateSlider(){
		const min = Number(slider.min);
		const max = Number(slider.max);
		const value = Number(slider.value);
		const percentage = (value - min) / (max - min) * 100;
		sliderSpan.innerHTML = `${value}/10`

		slider.style.background = `linear-gradient(to right, rgb(149, 230, 250) ${percentage}%, rgb(35, 76, 88) ${percentage}%)`;
	}
	slider.addEventListener('input', updateSlider);
	updateSlider();
});
//Handles level deletion
let deletedLevel = "";
document.getElementById("archiveLevel").addEventListener("click", () => {
  deleteLevel(deletedLevel, true);
	document.getElementById("archiveModal").close();
	document.getElementById("archiveModal").style.visibility = "hidden";
});
document.getElementById("deletePermanently").addEventListener("click", () => {
  deleteLevel(deletedLevel, false);
	document.getElementById("archiveModal").close();
	document.getElementById("archiveModal").style.visibility = "hidden";
});
document.getElementById("cancelDelete").addEventListener("click", () => {
  document.getElementById("archiveModal").close();
	document.getElementById("archiveModal").style.visibility = "hidden";
});
function openArchiveDialog(levelName) {
		document.getElementById("archiveModal").style.visibility = "visible";
    deletedLevel = levelName;
		document.getElementById("archiveLevelName").textContent = `Delete ${deletedLevel}`;
    const archiveDialog = document.getElementById("archiveModal");
    archiveDialog.showModal();
}
async function deleteLevel(levelName, shouldArchive) {
	const toArchive = list.find(level => level.name === levelName);
	const remainingLevels = list.filter(level => level.name !== levelName);
	list.splice(0, list.length, ...remainingLevels);
	players.forEach(player => {
		const deletedCompletions = player.complete.filter(completion => completion.name === levelName);
		if (shouldArchive) {
			player.archive.push(...deletedCompletions);
		}
		player.complete = player.complete.filter(completion => completion.name != levelName);
		player.pending = player.pending.filter(completion => completion.name != levelName);
	});
	if (shouldArchive && toArchive) {
    archive.push(toArchive);
		await saveArchive();
  }
	await saveLevels();
  await saveAllPlayers(players);
	loadList(list, "demon");
}
//MODAL PART
let selectedLevelId = null;
//Modal window to send levels part
function addModal(array) {
	document.querySelectorAll(".win").forEach(button => {
		button.addEventListener('click', async() => {
			const levelId = button.dataset.index;
			selectedLevelId = levelId;
			const levelName = array[levelId].name;
			if(button.classList.contains("completed") ){
				const confirmation = confirm("Do you want to remove your completion?");
				if (confirmation) {
					button.classList.remove("completed");
					button.classList.add("not");
					const remove = currentPlayer.complete.findIndex(level => level.name === levelName);
					currentPlayer.complete.splice(remove, 1);
					await savePlayer(currentPlayer);
					return;
				} else {
					return;
				}
			}
			const selectedLevel = document.getElementById("selectedLevel");
			if(!currentPlayer.complete.some(level => level.name === levelName)) {
				modal.showModal();
				selectedLevel.innerHTML = levelName;
			}
		});
	});
	closeModal.addEventListener('click', () => {
		modal.close();
	});
}
//Image preview
const imagePreview = document.getElementById("imagePreview");
const imageInput = document.getElementById("completionImage");

imageInput.addEventListener('change', () => {
	const input = imageInput.files[0];

	if(!input) {return}
	if(input.size > 10 * 1024 * 1024) {
		alert("Image cannot exceed 10 MB!");
		imageInput.value = "";
		return;
	}
	const imageURL = URL.createObjectURL(input);
	imagePreview.src = imageURL;
	imagePreview.style.display = "block";
});
const completionForm = document.getElementById("completionForm");
completionForm.addEventListener("submit", async (event) => {
	// Preventing page refresh
  event.preventDefault();
	event.stopImmediatePropagation();
	// Defining the file
  const file = imageInput.files[0];
	if (!file) {
    alert("Choose an image first!");
    return;
  }
	// Checking selected level
  if (selectedLevelId === null) {
    alert("No level selected!");
    return;
  }
	// Getting level name
	let levelName = "";
	let levelType = "";
	if(!weeklyActive) {
		levelName = list[selectedLevelId].name;
		levelType = "demon";
	} else {
		levelName = weeklyLevels.thisWeek[selectedLevelId].name;
		levelType = "weekly";
	}
	if (currentPlayer.pending.some(level => level.name === levelName)) {
		alert("You have already sent a request! Delete previous request first!");
		return;
	}
	if (currentPlayer.complete.some(level => level.name === levelName)) {
		alert("You have already completed the level!");
		return;
	}
	// Creating data with the image
  const formData = new FormData();
  formData.append("image", file);
	try {
    // Sending data
    const response = await fetch("http://localhost:3000/upload-completion", {
      method: "POST",
      body: formData
  	});
		// Checking server response
    if (!response.ok) {
			const errorText = await response.text();
			console.error("Server status:", response.status);
			console.error("Server response:", errorText);
			throw new Error("Image upload failed!");
		}
		// Reading JSON response
    const result = await response.json();
		// Saving completion
		console.log("Before push:", currentPlayer.pending);
  	currentPlayer.pending.push({
      name: levelName,
      date: new Date().toISOString(),
      proof: result.url,
			status: "pending",
			type: levelType
    });
		await savePlayer();
		 // Closing and resetting modal
		modal.close();
    completionForm.reset();
    imagePreview.src = "";
    imagePreview.style.display = "none";
    selectedLevelId = null;
		showSuccessAnimation();
		await loadMe();
		loadList(list, "demon");
	} catch (error) {
    console.error(error);
    alert("Something went wrong while uploading the image!");
  }
});
//Dynamic level search
const search = document.getElementById("searchLevel");
search.addEventListener("input", () => {
	if (!weeklyActive) {
		const target = search.value.toLowerCase();
		const result = list.filter(level => level.name.toLowerCase().startsWith(target));
		if(result.length > 0){
			loadList(result, "demon");
		} else {
			document.getElementById("listItem").innerHTML = `<p class="noLevel">No level found</p>`
			document.getElementById("count").innerHTML = `${result.length} levels`;
		}
	}
});
function showSuccessAnimation() {
    const successModal = document.getElementById("successModal");
    const star = successModal.querySelector(".star");

    successModal.showModal();

    star.querySelector("animateMotion").beginElement();

    setTimeout(() => {
        successModal.close();
    }, 2000);
}
/*Weekly Switch*/
const weeklySwitch = document.querySelector(".listSwitch");
weeklySwitch.addEventListener('change', () => {
	weeklyActive = !weeklyActive;
	const left = document.getElementById("leftSide");
	const right = document.getElementById("rightSide");
	left.classList.toggle("activeSide");
	right.classList.toggle("activeSide");
	document.querySelector(".searchArea").classList.toggle("hidden");
	document.querySelector(".inputArea").classList.toggle("hidden");
	if(left.classList.contains("activeSide")) {
		loadList(list, "demon");
	} else {
		loadList(weeklyLevels.thisWeek, "weekly");
	}
});