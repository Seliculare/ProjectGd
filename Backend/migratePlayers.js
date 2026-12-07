const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");

async function migratePlayers() {
  const oldPath = path.join(__dirname, "players-old.json");
  const newPath = path.join(__dirname, "players.json");
  const oldPlayers = JSON.parse(fs.readFileSync(oldPath, "utf8"));
  const migratedPlayers = await Promise.all(oldPlayers.map( async player => {
    const { pass, ...playerData } = player;
    const hash = await bcrypt.hash(pass, 12);
    return {
      ...playerData,
      passwordHash: hash
    };
  }));
  fs.writeFileSync(newPath, JSON.stringify(migratedPlayers, 2, null));
}
migratePlayers();