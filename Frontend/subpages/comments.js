export class Comment {
  constructor(parentComment, playername, levelName, comment) {
    this.commentId = crypto.randomUUID();
    this.parentComment = parentComment;
    this.playername = playername;
    this.comment = comment;
    this.levelName = levelName;
    this.date = new Date().toISOString();
    this.likes = [];
    this.dislikes = [];
  }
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