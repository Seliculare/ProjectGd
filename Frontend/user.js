import { list, players, currentPlayer, loadMe, loadPlayers } from "./data.js";
import { loadLevels } from "./data.js";
import { calculatePoints, playerPoints, getTheTime } from "./subpages/points.js";
await loadLevels();
await loadMe();
await loadPlayers();
let playerId = players.findIndex(user => user.name === currentPlayer.name);
//Title info
document.getElementById("profile").innerHTML = `Player Profile / ${currentPlayer.id + 1}<br><span>${currentPlayer.name.charAt(0).toUpperCase() + currentPlayer.name.slice(1)}</span>`;
function resetLeaderboard(elements) {
  elements.forEach(element => {
    element.classList.remove("ranked");
    void element.offsetWidth;
    element.classList.add("ranked");
  });
}
//How many skill points a level gives
function calculateSkillPoints(index, skill) {
  const rankWeight = 250 * Math.pow(0.06, index / 74);
  const skillWeight = 2 / 3 + (skill - 1) / 27;

  return Math.round(rankWeight * skillWeight);
}
//How many skill points a player has
function playerSkillPoints(player, skill, time) {
  let points = 0;
  player.complete.forEach(completion => {
    const completionDate = new Date(completion.date).getTime();
    const checkedDate = time === "all" ? 0 : getTheTime(time);
    if(completion.type === "demon" && completionDate >= checkedDate) {
      const completionId = list.findIndex(level => level.name === completion.name);
      if(completionId === -1) {return;}
      const level = list[completionId].skills;
      const adding = calculateSkillPoints(completionId, level[skill]);
      points += adding;
  }
  });
  return points;
}
//What's player's hardest level
function playerHardest(player){
  const hardest = list.find((level) => player.complete.some((completion) => completion.name === level.name));
  if(hardest) {
    return hardest;
  } else {
    return {name: ""};
  }
}
//Player's total levels
function playerTotal(player, time){
  const checkedDate = time === "all" ? 0 : getTheTime(time);
  const total = player.complete.filter(element => element.type === "demon" && new Date(element.date).getTime() >= checkedDate);
  return total.length;
}
document.getElementById("points").innerHTML = playerPoints(currentPlayer, "all");
document.getElementById("total").innerHTML = `${playerTotal(currentPlayer, "all")}/${list.length}`;
document.getElementById("hardest").innerHTML = playerHardest(currentPlayer).name;
//Leaderboard filters
const filterMethod = document.getElementById("filterMethod");
filterMethod.addEventListener("change", () => {
  sortPlayers(filterMethod.value);
  displayLeaderboard();
});
const timeFilter = document.getElementById("timeFilter");
timeFilter.addEventListener('change', () => {
  let chosenTime = timeFilter.value;
  leaderboardContent(chosenTime);
  sortPlayers(filterMethod.value);
  resetLeaderboard(document.querySelectorAll(".ranked"));
  displayLeaderboard();
});
//Leaderboard display
const leaderboard = document.getElementById("leaderboardContent");
let lbContent = [];
//New Array of all players
function leaderboardContent(time) {
  lbContent = players.map(player => {
    return {
      name: player.name.charAt(0).toUpperCase() + player.name.slice(1),
      points: playerPoints(player, time),
      ship: playerSkillPoints(player, "ship", time),
      wave: playerSkillPoints(player, "wave", time),
      flow: playerSkillPoints(player, "flow", time),
      timings: playerSkillPoints(player, "timings", time),
      total: playerTotal(player, time)
    };
  });
}
leaderboardContent("all");
//Sorting players by option
function sortPlayers(method) {
  lbContent.sort((a,b) => b[method] - a[method]);
}
sortPlayers("points");
const rank = lbContent.findIndex(player => player.name.toLowerCase() === currentPlayer.name.toLowerCase());
document.getElementById("rank").innerHTML = `#${rank + 1} Global Rank`;
//Displaying the leaderboard
function displayLeaderboard() {
  leaderboard.innerHTML = "";
  lbContent.forEach((player, index) => {
    const row = document.createElement("tr");
    row.classList.add("ranked");
    row.style.setProperty("--i", index);
    const values = [
      `#${index + 1}`,
      player.name,
      player.points,
      player.ship,
      player.wave,
      player.flow,
      player.timings,
      player.total
    ];
    values.forEach(value => {
      const cell = document.createElement("th");
      cell.textContent = value;
      row.appendChild(cell);
    });
    leaderboard.appendChild(row);
  });
}
displayLeaderboard();
//Max skill points
function maxSkillPoints(skill) {
  const max = list.reduce((acc, level, index) => {
    return acc + calculateSkillPoints(index, level.skills[skill]);
  }, 0);
  return max;
}
//Skills Chart
function radarMax() {
    const min = {};
    min.ship = maxSkillPoints("ship");
    min.wave = maxSkillPoints("wave");
    min.flow = maxSkillPoints("flow");
    min.timings = maxSkillPoints("timings");
    return Math.min(...Object.values(min));
}
//Skills chart
const ctx = document.getElementById("skillsChart");
new Chart(ctx, {
    type: "radar",
    data: {
        labels: ["Ship", "Wave", "Timings", "Flow"],

        datasets: [{
            label: "Player skills",
            data: [
                playerSkillPoints(currentPlayer, "ship", "all"),
                playerSkillPoints(currentPlayer, "wave", "all"),
                playerSkillPoints(currentPlayer, "timings", "all"),
                playerSkillPoints(currentPlayer, "flow", "all")
            ],
            backgroundColor: "rgba(69, 217, 245, 0.13)",
            borderColor: "#45D9F5",
            borderWidth: 2,
            pointBackgroundColor: "#45D9F5",
            pointBorderColor: "#FFFFFF",
            pointBorderWidth: 1.5,
            pointRadius: 5,
            pointHoverRadius: 10,
            pointHoverBackgroundColor: "#FFFFFF",
            pointHoverBorderColor: "#45D9F5",
            pointHoverBorderWidth: 3,
        }]
    },
    options: {
        responsive: true,
        scales: {
            r: {
                min: 0,
                max: radarMax(),
                ticks: {
                    display: false,
                    stepSize: 20
                },
                grid: {
                    color: "rgba(69, 217, 245, 0.12)",
                },
                angleLines: {
                    color: "rgba(69, 217, 245, 0.12)"
                },
                pointLabels: {
                    color: "#A8EFFF",
                    font: {
                        size: 14,
                        weight: "bold"
                    }
                }
            }
        },
        plugins: {
            legend: {
                display: false
            }
        },
        tooltip: {
                enabled: true,
                backgroundColor: "#0B1B2E",
                titleColor: "#45D9F5",
                bodyColor: "#FFFFFF",
                borderColor: "#45D9F5",
                borderWidth: 1,
                padding: 12,
                displayColors: false
            }
    }
});
//History chart
const history = currentPlayer.complete
  .filter(level => (level.type ?? "demon") === "demon")
  .map(level => {
    const rank = list.findIndex(demon => demon.name === level.name);
    if (rank === -1) return null;
    return {
      name: level.name,
      date: level.date,
      rank: rank + 1
    };
  })
  .filter(level => level !== null);
history.sort((a, b) =>
    new Date(a.date) - new Date(b.date)
);
const groupedHistory = Object.values(history.reduce((group, level) => {
  const day = new Date(level.date).toLocaleDateString("sv-SE");
    if(!group[day]){
      group[day] = {
        date: day,
        levels: []
      }
    }
      group[day].levels.push(level);
      return group;
    }, {})
);
const historyChart = document.getElementById("playerHistory");
new Chart(historyChart, {
    type: "line",
    data: {
        datasets: [{
            label: "Player Progress",
            data: groupedHistory.map(day => ({
              x: new Date(day.date).getTime(),
              y: Math.min(...day.levels.map(level => level.rank)),
              levels: day.levels
            })),
            borderColor: "#45D9F5",
            backgroundColor: "#45D9F5",
            tension: 0.2,
            pointRadius: 5,
            pointHoverRadius: 8,
            pointBackgroundColor: "#1e3149",
            pointBorderColor: "#45D9F5",
            pointBorderWidth: 2,
            pointHoverBackgroundColor: "#45D9F5",
            pointHoverBorderColor: "#FFFFFF"
        }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: {bottom: 15} 
      }, 
      scales: {
        x: {
          type: "linear",
          grid: {
            color: "rgba(150, 180, 200, 0.08)"
          },
          ticks: {
            maxTicksLimit: 75,
            minRotation: 0,
            maxRotation: 0,
            padding: 8,
            callback: value =>
            new Date(value).toLocaleDateString("pl-PL")
          }
        },
        y: {
          reverse: true,
          min: 0,
          max: 75
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            title: context => {
              return new Date(context[0].parsed.x).toLocaleDateString("pl-PL");
            },
            label: context => {
              return context.raw.levels.map(level =>
                `${level.name} (#${level.rank})`
              );
            }
          }
        },
        legend: {
          labels: {
            color: "#E5F4F7"
          }
        }
      }
    }
  }
);