import { Comment, createPixels } from "./comments.js";
import { players, currentPlayer, loadMe, list, loadLevels, loadPlayers } from "../data.js";
await loadLevels();
await loadMe();
await loadPlayers();
let playerId = players.findIndex(user => user.name === currentPlayer.name);
//YT link to img
function getYtImg(link){
	if(!link) {return ""};
	const fromImg = new URL(link);
	const address = fromImg.hostname === "youtu.be" ? fromImg.pathname.slice(1) : 	fromImg.searchParams.get("v");
	return `https://img.youtube.com/vi/${address}/maxresdefault.jpg`;
}
//Getting level ID
const params = new URLSearchParams(window.location.search);
const index = Number(params.get("id"));
//Displaying the level
document.getElementById("levelName").innerHTML = list[index].name;
const video = getYtImg(list[index].link);
document.querySelector(".video").innerHTML = `<a href="${list[index].link}"><img src="${video}"></a>`;
//Level information
const date = new Date(list[index].date);
document.getElementById("date").innerHTML = `<div>Added on:<span>${date.toLocaleDateString("pl-PL")}</span></div>`;
document.getElementById("points").innerHTML = `<div>Points:<span>${Math.round(250 * 0.93 ** index)}</span></div>`;
const difficultyText = document.getElementById("levelDifficulty");
const difficulty = list[index].difficulty;
if (difficulty < 10) {
  difficultyText.textContent = "Medium Demon";
} else if (difficulty < 15) {
  difficultyText.textContent = "Hard Demon";
} else if (difficulty < 20) {
  difficultyText.textContent = "Insane Demon";
} else {
  difficultyText.textContent = "Extreme Demon";
}
//Creating an array of victors
const victors = players.filter(player => player.complete.some(level => level.name === list[index].name)).map(player => {
  const completion = player.complete.find(level => level.name === list[index].name);
  return {
    name: player.name,
    date: completion.date
  }
});
//Displaying total victors and the list
document.getElementById("victors").innerHTML = `<div>Victors:<span>${victors.length}</span></div>`;
victors.sort((a, b) =>
    new Date(a.date) - new Date(b.date)
);
victors.forEach(victor => {
  const name = victor.name.charAt(0).toUpperCase() + victor.name.slice(1);
  const date = new Date(victor.date).toLocaleDateString("pl-PL");
  const victorRow = `
    <div class="victorsRow">
      <div class="victorsTitle">
        <h1>${name}</h1>
        <p>First victor</p>
      </div>
      <p>${date}</p>
    </div>`
  document.getElementById("levelVictors").insertAdjacentHTML("beforeend", victorRow);
});
/*Comment section*/
let comments = JSON.parse(localStorage.getItem("comments")) || [];
const uwrapComments = document.getElementById("unwrapComments");
uwrapComments.addEventListener('click', () => {
  const commentList = document.querySelector(".commentList");
  commentList.classList.toggle("hidden");
});
let sortMethod = "Most liked";
let reply = null;
const postComment = document.getElementById("postComment");
postComment.addEventListener("click", () => {
  postComment.disabled = true;
  newComment();
  setTimeout(() => {
    reply = null;
    postComment.disabled = false;
  }, 1000);
});
const inputError = document.querySelector(".commentError");
const noReplyInput = `
  <div class="respondingBox">
    <h2>Share your opinion!</h2>
  </div>`
function newComment() {
  const playerName = players[playerId].name;
  const comment = document.getElementById("inputComment").value;
  let inputTitle = document.querySelector(".inputTitle");
  if(comment.length > 10) {
    const levelName = list[index].name;
    const addedComment = new Comment(reply, playerName, levelName, comment);
    comments.push(addedComment);
    displayComments("Most liked");
    console.log(comments);
    inputError.classList.add("hidden");
    inputTitle.innerHTML = noReplyInput;
  } else {
    inputError.classList.remove("hidden");
  }
  document.getElementById("inputComment").value = "";
}
function sortComments(array, method, isParent = false) {
  if(array.length < 2) {return}
  if(method === "Most liked") {
    array.sort((a, b) => {
      const commentA = isParent ? a.parent : a;
      const commentB = isParent ? b.parent: b;
      return commentB.likes.length - commentA.likes.length;
    });
  }
  if(method === "Newest") {
    array.sort((a, b) => {
      const commentA = isParent ? a.parent : a;
      const commentB = isParent ? b.parent : b;
      return new Date(commentB.date).getTime() - new Date(commentA.date).getTime();
    });
  }
}
const filterList = document.getElementById("filterComments");
filterList.addEventListener('change', () => {
  sortMethod = filterList.value;
  displayComments(sortMethod);
});
function timeAgo(commentDate) {
  console.log(typeof commentDate);
  const difference = Date.now() - new Date(commentDate).getTime();
  const minutes = Math.floor(difference / 60000);
  const hours = Math.floor(difference / 3600000);
  const days = Math.floor(difference / 86400000);
  if (minutes < 10) return "Just now";
  if (minutes < 60) return `${minutes} minutes ago`;
  if (hours < 24) return `${hours} hours ago`;
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} months ago`
}
function likeButtonEvent(commentId, type) {
  const likedComment = comments.find(comment => comment.commentId == commentId);
  if (!likedComment) return;
  const oppositeType = type === "likes" ? "dislikes" : "likes";
  likedComment[oppositeType] = likedComment[oppositeType].filter(
    name => name !== currentPlayer.name);
  if(!likedComment[type].includes(currentPlayer.name)) {
    likedComment[type].push(currentPlayer.name);
  } else {
    likedComment[type] = likedComment[type].filter(name => name !== currentPlayer.name);
  }
}
function updateLikeButtons(commentId) {
  const comment = comments.find(item => item.commentId == commentId);
  if (!comment) return;
  const likeB = document.querySelector(`.likeB[data-id="${commentId}"]`);
  const dislikeB = document.querySelector(`.dislikeB[data-id="${commentId}"]`);
  likeB.querySelector("span").textContent = comment.likes.length;
  dislikeB.querySelector("span").textContent = comment.dislikes.length;
}
function addLikeButtons() {
  document.querySelectorAll(".likeB").forEach(button => {
    button.addEventListener('click', () => {
      const commentId = button.dataset.id;
      likeButtonEvent(commentId, "likes");
      updateLikeButtons(commentId);
      button.classList.remove("animate");
      void button.offsetWidth;
      button.classList.add("animate");
    });
  });
  document.querySelectorAll(".dislikeB").forEach(button => {
    button.addEventListener('click', () => {
      const commentId = button.dataset.id;
      likeButtonEvent(commentId, "dislikes");
      updateLikeButtons(commentId);
      button.classList.remove("animate");
      void button.offsetWidth;
      button.classList.add("animate");
    });
  });
}
function addCommentMenu() {
  document.querySelectorAll(".menuDrop").forEach(button => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      button.nextElementSibling.style.display = "flex";
      button.classList.add("active");
    });
  });
  document.addEventListener('click', () => {
    document.querySelectorAll(".actionMenu").forEach(menu => {
      menu.style.display = "none";
    });
  })
}
function addDeleteButtons() {
  document.querySelectorAll(".deleteComment").forEach(button => {
    button.addEventListener('click', () => {
      const commentId = button.dataset.id;
      comments = comments.filter(item => item.commentId !== commentId);
      const comment = document.querySelector(`.comment[data-id="${commentId}"]`);
      if (!comment) return;
      comment.classList.add("deleteComment");
      let counter = 0;
      const interval = setInterval(() => {
        createPixels(comment);
        counter++;
        if(counter >= 50) {
          clearInterval(interval);
        }
      }, 10);
      setTimeout( () => {
        comment.remove();     
      }, 1000);
    });
  });
}
function addReplyButtons() {
  const inputTitle = document.querySelector(".inputTitle");
  document.querySelectorAll(".replyB").forEach(button => {
    button.addEventListener('click', () => {
      reply = button.dataset.id;
      const comment = comments.find(comment => comment.commentId === reply);
      inputTitle.innerHTML = `
        <div class="respondingBox">
          <h2>Replying to ${comment.playername}</h2>
          <p>"${comment.comment}"</p>
        </div>
        <button id="closeReply">×</button>`
      document.getElementById("closeReply").addEventListener('click', () => {
        inputTitle.innerHTML = noReplyInput;
        reply = null;
      });
    });
  });
}
function createComment(item, isReply) {
  const isParent = isReply === "parent" ? item.parent : item;
  const isAuthor = isParent.playername === currentPlayer.name;
  const commentClass = isReply === "parent" ? "parentComment" : "childrenComment";
  const actionsHTML = isAuthor ? `
    <div class="commentActions">
      <button class="menuDrop">⋮</button>
      <div class="actionMenu">
      <button data-id="${isParent.commentId}" class="editComment">
        <img src="../images/pencil.svg"> Edit
      </button>
      <div class="division"></div>
      <button data-id="${isParent.commentId}" class="deleteComment">Delete</button>
    </div>
  </div>` : "";
  const displayDate = timeAgo(isParent.date);
  return `
    <div data-id="${isParent.commentId}" class="${commentClass} comment">
      <div class="commentHeader">
        <div class="commentPlayer">
        <div class="avatarBox"><img src="../images/user.png"></div>
        <h3>${isParent.playername.charAt(0).toUpperCase() + isParent.playername.slice(1)}</h3>
      </div>
      <div class="commentEdit">
        <p>${displayDate}</p>
        ${actionsHTML}
      </div>
    </div>
    <div class="commentContent">
      <p>${isParent.comment}</p>
    </div>
    <div class="commentButtons">
      <button class="likeB" data-id="${isParent.commentId}">
        <img src="../images/thumbup.svg"> 
        <span> ${isParent.likes.length}</span>
      </button>
      <button class="dislikeB" data-id="${isParent.commentId}">
        <img src="../images/thumbdown.svg">
        <span> ${isParent.dislikes.length}</span>
      </button>
      <button data-id="${isParent.commentId}" class="replyB">Reply</button>
    </div>
  </div>`
}
function displayComments(method) {
  const levelComments = comments.filter(comment => comment.levelName === list[index].name);
  const commentCount = document.getElementById("commentCount");
  commentCount.textContent = `(${levelComments.length})`;
  if(levelComments) {
    const commentBox = document.querySelector(".commentList");
    const parents = levelComments
      .filter(comment => comment.parentComment === null)
      .map(parent => ({parent: parent, children: []}));
    sortComments(parents, method, true);
    levelComments.forEach(comment => {
      if(comment.parentComment === null) {return}
      const parentIndex = parents.findIndex(item => item.parent.commentId === comment.parentComment);
      parents[parentIndex].children.push(comment);
    });
    parents.forEach(item => {
        sortComments(item.children, method);
    });
    commentBox.innerHTML = parents.map(item => {
      return `${createComment(item, "parent")}
        ${item.children.map(child => {
          return createComment(child, "children");
        }).join("")}`;
    }).join("");
    addLikeButtons();
    addCommentMenu();
    addDeleteButtons();
    addReplyButtons();
  }                                                                                                                                   
}
displayComments(sortMethod);

//History chart
const historyChart = document.getElementById("historyChart");
const maxRank = Math.max(...list[index].rankHistory.map(entry => entry.rank));
new Chart(historyChart, {
  type: "line",
  data: {
    datasets: [{
      label: "Rank over time",
      data: list[index].rankHistory.map(rank => ({
        x: new Date(rank.date).getTime(),
        y: rank.rank + 1,
        originalRank: rank.rank
      })),
      borderColor: "#45D9F5",
      pointRadius: 5,
      pointHoverRadius: 8,
      pointBackgroundColor: "#101925",
      pointBorderColor: "#45D9F5",
      pointBorderWidth: 2,
      pointHoverBackgroundColor: "#45D9F5",
      pointHoverBorderColor: "#FFFFFF",
      fill: {
        target: { value: maxRank + 2 },
        above: "#2f7b8a65"
      }
    }]
  },
  options: {
    maintainAspectRatio: false,
    scales: {
      x: {
        type: "linear",
        grid: {
          color: "rgba(150, 180, 200, 0.08)"
        },
        ticks: {
          color: "#f0f8ff",
          maxTicksLimit: 75,
          minRotation: 0,
          maxRotation: 0,
          padding: 8,
          callback: value => new Date(value).toLocaleDateString("pl-PL")
        }
      },
      y: {
        grid: {
          color: "rgba(150, 180, 200, 0.08)"
        },
        reverse: true,
        min: 0,
        max: maxRank + 2,
        ticks: {
          color: "#f0f8ff",
          maxTicksLimit: maxRank,
          stepSize: 1
        }
      }
    },
    plugins: {
      tooltip: {
        callbacks: {
          title: context => {
            return new Date(context[0].parsed.x).toLocaleDateString("pl-PL");
          },
          label: context => {
            return `Rank #${context.raw.originalRank + 1}`
          }
        }
      },
      legend: {
        labels: {
          color: "#E5F4F7"
        }
      }
    }
  },
  plugins: [{
    id: "neonGlow",
    beforeDatasetDraw(chart, args) {
      const ctx = chart.ctx;
      const meta = chart.getDatasetMeta(args.index);
      if (meta.type !== "line") return;
      const line = meta.dataset;
      ctx.save();
      ctx.shadowColor = "#45D9F5";
      ctx.shadowBlur = 10;
      ctx.strokeStyle = "#45D9F5";
      ctx.lineWidth = 8;
      ctx.globalAlpha = 0.9;
      line.draw(ctx);
      ctx.restore();
    }
  }]
});