export let players = [];
export let currentPlayer = null;

export async function loadPlayers() {
    const response = await fetch("http://localhost:3000/api/players", {
        credentials: "include"
    });

    if (!response.ok) {
        throw new Error("Failed to load players");
    }

    players = await response.json();
}

export async function loadMe() {
    const response = await fetch("http://localhost:3000/api/me", {
        credentials: "include"
    });

    if (!response.ok) {
        throw new Error("Failed to load current player");
    }

    currentPlayer = await response.json();
}
