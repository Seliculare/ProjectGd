export let list = [];
export let archive = [];
export let weeklyLevels = [];
export let players = [];
export let currentPlayer = null;
export let comments = [];

export async function loadLevels() {
  const response = await fetch("http://localhost:3000/api/levels");
  if(!response.ok) {throw new Error("Failed to load the list")}
  list = await response.json();
}
export async function saveLevels() {
  const response = await fetch("http://localhost:3000/api/levels", {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(list)
  });
  if(!response.ok) {throw new Error("Failed to save the list");}
}
export async function loadArchive() {
  const response = await fetch("http://localhost:3000/api/archive");
  if(!response.ok) {throw new Error("Failed to load the archive")}
  archive = await response.json();
}
export async function saveArchive() {
  const response = await fetch("http://localhost:3000/api/archive", {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-type": "application/json"
    },
    body: JSON.stringify(archive)
  });
}
export async function loadWeekly() {
  const response = await fetch("http://localhost:3000/api/weekly");
  if(!response.ok) {throw new Error("Failed to load weekly levels")}
  weeklyLevels = await response.json();
}
export async function saveWeekly() {
  const response = await fetch("http://localhost:3000/api/weekly", {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-type": "application/json"
    },
    body: JSON.stringify(weeklyLevels)
  });
}
export async function loadPlayers() {
  const response = await fetch("http://localhost:3000/api/players", {
    credentials: "include"
  });
  if(!response.ok) {throw new Error("Failed to load players")}
  players = await response.json();
}
export async function loadMe() {
  const response = await fetch("http://localhost:3000/api/me", {
    credentials: "include"
  });
  if(!response.ok) {throw new Error("Failed to load players")}
  currentPlayer = await response.json();
}
export async function savePlayer() {
  const response = await fetch("http://localhost:3000/api/savePlayer", {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-type": "application/json"
    },
    body: JSON.stringify({
      complete: currentPlayer.complete,
      pending: currentPlayer.pending,
      archive: currentPlayer.archive,
      favorite: currentPlayer.favorite,
      achievements: currentPlayer.achievements
    })
  });
}
export async function register(name, mail, password) {
  const response = await fetch("http://localhost:3000/api/register", {
    method: "POST",
    headers: {
      "Content-type": "application/json"
    },
    body: JSON.stringify({name, mail, password})
  });
  const data = await response.json();
  return data;
}
export async function login(name, password) {
  const response = await fetch("http://localhost:3000/api/login", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-type": "application/json"
    },
    body: JSON.stringify({name, password}),
  });
  const data = await response.json();
  return data.message;
}
export async function saveAllPlayers() {
  const response = await fetch("http://localhost:3000/api/saveAllPlayers", {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(players)
  });
  if (!response.ok) {
    throw new Error("Failed to save players");
  }
}
export async function loadCommentsData(levelName) {
  const response = await fetch("http://localhost:3000/api/comments");
  if(!response.ok) {throw new Error("Failed to load comments")}
  const data = await response.json();
  comments = data.filter(item => item.levelName = levelName);
}
export async function addComment(levelName, comment, parentComment = null) {
  const response = await fetch("http://localhost:3000/api/comments", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({levelName, comment, parentComment})
  });
  if (!response.ok) {
    throw new Error("Failed to add comment");
}
return await response.json();
}
export async function editComment(comment) {
  const commentId = comment.commentId;
  const response = await fetch(`http://localhost:3000/api/comments/${commentId}`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({comment: comment.comment})
  });
  if (!response.ok) {
    throw new Error("Failed to edit comment");
  }
  return await response.json();
}
export async function deleteComment(commentId) {
  const response = await fetch(`http://localhost:3000/api/comments/${commentId}`, {
    method: "DELETE",
    credentials: "include"
  });
  if (!response.ok) {
    throw new Error("Failed to delete comment");
  }
  return await response.json();
}
export async function reaction(commentId, type) {
  const response = await fetch(`http://localhost:3000/api/comments/${commentId}/reaction`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({type: type})
  });
  if(!response.ok) {
    throw new Error("Failed to react");
  }
  return await response.json();
}
export async function changePassword(oldPassword, newPassword, playerName = null) {
  const response = await fetch("http://localhost:3000/api/changePassword", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({oldPassword: oldPassword, newPassword: newPassword, playerName: playerName})
  });
  const data = await response.json();
  if(!response.ok) {
    throw new Error(data.message || "Failed to change password");
  }
  return data;
}
export async function logout() {
  const response = await fetch("http://localhost:3000/api/logout", {
    method: "POST",
    credentials: "include"
  });
  return await response.json();
}