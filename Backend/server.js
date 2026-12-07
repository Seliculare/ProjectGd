//Libraries
const Player = require("./players");
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const session = require("express-session");
const { achievements } = require("../Frontend/subpages/achievements");

const app = express();
const PORT = 3000;

//Avatar photo folder
const uploadsFolder = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsFolder)) {
    fs.mkdirSync(uploadsFolder, { recursive: true });
}
//Completion photo folder
const completionFolder = path.join(__dirname, "completions");
if (!fs.existsSync(completionFolder)) {
    fs.mkdirSync(completionFolder, { recursive: true});
}
//CORS communication
app.use(cors({
    origin: "http://localhost:5500",
    credentials: true
}));
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET || "dev-secret-change-this",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    }
}));
//Sharing saved photos
app.use("/uploads", express.static(uploadsFolder));
app.use("/completions", express.static(completionFolder));
// Storage destination, naming and rules for avatars
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsFolder);
    },
    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const filename = crypto.randomUUID() + extension;

        cb(null, filename);
    }
});
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5 MB
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Dozwolone są tylko zdjęcia!"));
        }
    }
});
//Storage destination, naming and rules for completions
const completionStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, completionFolder);
    },
    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const filename = crypto.randomUUID() + extension;

        cb(null, filename);
    }
});
const uploadCompletion = multer({
    storage: completionStorage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10 MB
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Dozwolone są tylko zdjęcia!"));
        };
    }
});
//Receiving the completion photo
app.post("/upload-completion", uploadCompletion.single("image"), (req, res) => {
    res.json({
        message: "Completion image saved!",
        filename: req.file.filename,
        url: `/completions/${req.file.filename}`
    });
});
app.get("/api/levels", (req, res) => {
    const filePath = path.join(__dirname, "levels.json");
    const levels = JSON.parse(
        fs.readFileSync(filePath, "utf8")
    );

    res.json(levels);
});
app.get("/api/archive", (req, res) => {
    const filePath = path.join(__dirname, "archive.json");
    const archive = JSON.parse(fs.readFileSync(filePath, "utf8"));
    res.json(archive);
});
app.get("/api/weekly", (req, res) => {
    const filePath = path.join(__dirname, "weekly.json");
    updateWeekly();
    const weekly = JSON.parse(fs.readFileSync(filePath, "utf8"));
    res.json(weekly);
});
//Receiving the avatar
app.post("/upload", upload.single("image"), (req, res) => {
    res.json({
        message: "Zdjęcie zostało zapisane!",
        filename: req.file.filename,
        url: `/uploads/${req.file.filename}`
    });
});
/*THE ACCOUNT SYSTEM!*/
function loadPlayers() {
    return JSON.parse(
        fs.readFileSync(path.join(__dirname, "players.json"), "utf-8")
    );
}
function savePlayers(players) {
    fs.writeFileSync(
        path.join(__dirname, "players.json"), 
        JSON.stringify(players, null, 2)
    );
}
app.post("/api/register", async (req, res) => {
    const { name, mail, password } = req.body;
    //Normalize data
    const username = name?.trim().toLowerCase();
    const email = mail?.trim().toLowerCase();
    //Validate fields
    if (!username || !email || !password) {
        return res.status(400).json({
            message: "All fields are required!"
        });
    }
    //Validate the mail
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if(!emailRegex.test(email) || email.length > 32) {
        return res.status(400).json({
            message: "Incorrect email format!"
        });
    }
    //Validate password
    const isValid = /\d/.test(password) && 
        /[A-Z]/.test(password) && 
        /[^a-zA-Z0-9]/.test(password) && 
        password.length >= 8 && 
        password.length <= 24;
    if(!isValid) {
        return res.status(400).json({
            message: "Incorrect password format"
        });
    }
    if(username.length > 18) {
        return res.status(400).json({
            message: "Username is too long"
        });
    } 
    //Check existing accounts
    const players = loadPlayers();
    const nameExist = players.some(player => player.name === username);
    const emailExists = players.some(player => player.mail === email);
    if(nameExist || emailExists) {
        return res.status(400).json({
            message: nameExist ? "Username taken" : "Email taken"
        });
    }
    //Creating new player
    const  passwordHash = await bcrypt.hash(password, 12);
    const newPlayer = {
        id: crypto.randomUUID(),
        name: username,
        mail: email,
        passwordHash: passwordHash,
        complete: [],
        pending: [],
        archive: [],
        permissions: "guest",
        registerDate: new Date().toISOString(),
        favorite: [],
        achievements: []
    };
    //Saving the player
    players.push(newPlayer);
    savePlayers(players);
    //Server Response
    res.status(201).json({
        message: "Account registered successfully",
        player: {
            id: newPlayer.id,
            name: newPlayer.name,
            permissions: newPlayer.permissions
        }
    });
});
function getPublicPlayer(player) {
    return {
        name: player.name,
        complete: player.complete,
        pending: player.pending,
        archive: player.archive,
        permissions: player.permissions,
        registerDate: player.registerDate,
        achievements: player.achievements
    };
}
app.post("/api/login", async (req, res) => {
    const { name, password } = req.body;
    const username = name?.trim().toLowerCase();
    if(!username || !password) {
        return res.status(400).json({
            message: "All fields are required!"
        });

    }
    const players = loadPlayers();
    const player = players.find(user => user.name === username);
    if(!player) {
        return res.status(400).json({
            message: "Incorrect username!"
        });
    }
    const passwordMatch = await bcrypt.compare(password, player.passwordHash);
    if(!passwordMatch) {
        return res.status(401).json({
            message: "Incorrect password!"
        });
    }
    //Creating a session
    req.session.regenerate((err) => {
        if(err) {
            return res.status(500).json({
                message: "Session could not be created"
            });
        }
        req.session.playerId = player.id;
        console.log(req.session.playerId);
        req.session.save((err) => {
            if(err) {
                return res.status(500).json({
                    message: "Could not save session"
                });
            }
            res.status(200).json({
                message: "Login successful"
            });
        })
    });
});
function authenticate(req, res, next) {
    if (!req.session.playerId && req.session.playerId !== 0) {
        return res.status(401).json({
            message: "You must be logged in"
        });
    }
    const players = loadPlayers();
    const player = players.find(user => user.id === req.session.playerId);
    if(!player) {
        return res.status(401).json({
            message: "Player not found"
        });
    }
    req.player = player;
    next();
}
app.get("/api/me", authenticate, (req, res) => {
    const player = req.player;
    res.status(200).json({
        id: player.id,
        name: player.name,
        mail: player.mail,
        complete: player.complete,
        pending: player.pending,
        archive: player.archive,
        permissions: player.permissions,
        registerDate: player.registerDate,
        favorite: player.favorite,
        achievements: player.achievements
    });
});
app.get("/api/players", authenticate, (req, res) => {
    const players = loadPlayers();
    if(req.player.permissions === "admin") {
        const adminPlayers = players.map(player => {
            const { passwordHash, ...playerData } = player;
            return playerData;
        });
        return res.status(200).json(adminPlayers);
    }
    const publicPlayers = players.map(player => getPublicPlayer(player));;
    return res.status(200).json(publicPlayers);
});
app.post("/api/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                message: "Logout failed"
            });
        }
        res.clearCookie("connect.sid");
        res.status(200).json({
            message: "Logout successful"
        });
    });
});
function getFieldsToUpdate(updates) {
    if(!updates || typeof updates !== "object" || Array.isArray(updates)) {
        throw new Error("Invalid data!")
    }
    const allowedFields = ["complete", "favorite", "archive", "pending", "achievements"];
    const fieldsToUpdate = allowedFields.filter(item => {
        return Object.prototype.hasOwnProperty.call(updates, item)
    });
    if(fieldsToUpdate.length === 0) {
        throw new Error("No data to save");
    }
    for (const field of fieldsToUpdate) {
        if(!Array.isArray(updates[field])) {
           throw new Error("Invalid data type");
        }
    }
    return fieldsToUpdate;
}
app.put("/api/saveAllPlayers", authenticate, (req, res) => {
    if(req.player.permissions !== "admin") {
        return res.status(403).json({
            message: "Access denied"
        });
    }
    const players = loadPlayers();
    const updates = req.body;
    try {
        updates.forEach((update, index) => {
            const updatedFields = getFieldsToUpdate(update);
            for (const field of updatedFields) {
                players[index][field] = update[field];
            }
        });
    } catch(err) {
        return res.status(400).json({
            message: err
        });
    }
    savePlayers(players);
    res.status(200).json({
        message: "Data saved successfully!"
    });
});
app.put("/api/savePlayer", authenticate, (req, res) => {
    const updates = req.body;
    let fieldsToUpdate;
    try {
        fieldsToUpdate = getFieldsToUpdate(updates);
    } catch(err) {
        return res.status(400).json({
            message: err.message
        });
    }
    const players = loadPlayers();
    const index = players.findIndex(user => user.id === req.session.playerId);
    for (const field of fieldsToUpdate) {
        players[index][field] = updates[field];
    }
    savePlayers(players);
    req.player = players[index];
    res.status(200).json({
        message: "Data saved successfully"
    });
});
//Weekly update
function getNextMonday() {
    const date = new Date();
    const day = date.getDay();
    const daysUntilMonday = (8 - day) % 7 || 7;

    date.setDate(date.getDate() + daysUntilMonday);
    return date.toISOString().slice(0, 10);
}
function updateWeekly() {
    const filePath = path.join(__dirname, "weekly.json");
    const weekly = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    const today = new Date().toISOString().slice(0, 10);
    if(today >= weekly.date) {
        weekly.thisWeek = weekly.nextWeek;
        weekly.nextWeek = [];
        weekly.date = getNextMonday();
        fs.writeFileSync(filePath, JSON.stringify(weekly, null, 2));
    }
}
//Weekly array
function saveWeekly(weekly) {
    fs.writeFileSync(
        path.join(__dirname, "weekly.json"),
        JSON.stringify(weekly, null, 2)
    );
}
app.put("/api/weekly", (req, res) => {
    const weekly = req.body;
    saveWeekly(weekly);
    res.json({message: "Weekly saved successfully!"});
})
//List array
function saveLevels(levels) {
    fs.writeFileSync(
        path.join(__dirname, "levels.json"),
        JSON.stringify(levels, null, 2)
    );
}
app.put("/api/levels", authenticate, (req, res) => {
    if(req.player.permissions !== "admin") {
        res.status(403).json({
            message: "Access denied"
        });
    }
    const levels = req.body;
    saveLevels(levels);
    res.json({message: "Levels saved succesfully!"});
});
//Archive array
function saveArchive(archive) {
    fs.writeFileSync(path.join(__dirname, "archive.json"),
        JSON.stringify(archive, null, 2)
    );
}
app.put("/api/archive", (req, res) => {
    const archive = req.body;
    saveArchive(archive);
    res.json({message: "Archive saved succesfully"});
});
//Running the server
app.listen(PORT, () => {
    console.log(`Serwer działa na http://localhost:${PORT}`);
});