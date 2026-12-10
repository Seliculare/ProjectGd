//Libraries
const Player = require("./players");
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const generator = require("generate-password");
const session = require("express-session");
const { achievements } = require("../Frontend/subpages/achievements");

const app = express();
const PORT = 3000;

const passwordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, //15 minutes
    limit: 5,
    message: {
        message: "Too many attempts. Try again in 15 minutes"
    },
    standardHeaders: true,
    legacyHeaders: false
});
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
//Comments
app.get("/api/weekly", (req, res) => {
    const filePath = path.join(__dirname, "weekly.json");
    updateWeekly();
    const weekly = JSON.parse(fs.readFileSync(filePath, "utf8"));
    res.json(weekly);
});
function loadComments() {
    const filePath = path.join(__dirname, "comments.json");
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
}
let commentsQueue = Promise.resolve();
function updateComments(callback) {
    const operation = commentsQueue.then(() => {
        const comments = loadComments();
        const result = callback(comments);
        const filePath = path.join(__dirname, "comments.json");
        fs.writeFileSync(filePath, JSON.stringify(comments, null, 2));
        return result;
    });
    commentsQueue = operation.catch((err) => {
        console.log(err);
    });
    return operation;
}
function saveComments(comment) {
    return updateComments(comments => {
        comments.push(comment);
        return comment;
    });
}
//Load comments
app.get("/api/comments", (req, res) => {
    const comments = loadComments();
    res.json(comments);
});
//New comment
app.post("/api/comments", authenticate, async (req, res) => {
    try {
        const { levelName, comment, parentComment = null } = req.body;
        if (typeof comment !== "string" || comment.length < 10 || comment.length > 1000) {
            return res.status(400).json({
                message: "Invalid data type"
            });
        }
        const newComment = {
            commentId: crypto.randomUUID(),
            parentComment: parentComment,
            levelName: levelName.trim(),
            comment: comment.trim(),
            playerName: req.player.name,
            playerId: req.player.id,
            likes: [],
            dislikes: [],
            date: new Date().toISOString(),
            isEdited: false
        };
        if (parentComment !== null) {
            const comments = loadComments();
            const parent = comments.find(item => item.commentId === parentComment);
            if (!parent || parent.parentComment !== null || parent.levelName !== newComment.levelName) {
                return res.status(400).json({
                    message: "Invalid parent comment"
                });
            }
        }
        await saveComments(newComment);
        res.status(201).json({
            message: "Comment added",
        });
    } catch(err) {
        console.error(err);
        res.status(err.status || 500).json({
            message: "Couldn't add the comment"
        });
    }
});
//Editing existing comment
app.put("/api/comments/:commentId", authenticate, async(req, res) => {
    try {
        const {commentId} = req.params;
        const { comment } = req.body;
        if (typeof comment !== "string" || comment.length < 10 || comment.length > 1000) {
            return res.status(400).json({
                message: "Invalid data type"
            });
        }
        await updateComments(comments => {
            const index = comments.findIndex(item => item.commentId === commentId);
            if (index === -1) {
                const err = new Error("Comment not found");
                err.status = 404;
                throw err;
            }
            const isAuthor = String(comments[index].playerName) === String(req.player.name);
            const isAdmin = req.player.permissions === "admin";
            if(!isAuthor && !isAdmin) {
                const err = new Error("No permissions");
                err.status = 403;
                throw err;
            }
            comments[index].comment = comment;
            comments[index].isEdited = true;
        });
        return res.status(200).json({
            message: "Edits saved!"
        })
    } catch (err) {
        console.log(err);
        res.status(err.status || 500).json({
            message: err.message
        })
    }

});
//Deleting comment
app.delete("/api/comments/:commentId", authenticate, async(req, res) => {
    try {
        const { commentId } = req.params;
        await updateComments(comments => {
            const target = comments.find(item => item.commentId === commentId);
            if(!target) {
                const err = new Error("Comment not found");
                err.status = 404;
                throw err;
            }
            const isAuthor = String(req.player.name) === String(target.playerName);
            const isAdmin = req.player.permissions === "admin";
            if(!isAuthor && !isAdmin) {
                const err = new Error("Permission denied");
                err.status = 403;
                throw err;
            }
            if(target.parentComment === null) {
                for (let i = comments.length - 1; i >= 0; i--) {
                    if(comments[i].parentComment === target.commentId) {
                        comments.splice(i, 1);
                    }
                }
            }   
            const index = comments.findIndex(item => item.commentId === commentId);
            comments.splice(index, 1);
        });
        res.status(200).json({
            message: "Comment deleted"
        });
    } catch (err) {
        console.log(err);
        res.status(err.status || 500).json({
            message: err.message
        })
    }
});
//Handling likes and dislikes
app.put("/api/comments/:commentId/reaction", authenticate, async (req, res) => {
    try {
        const {commentId} = req.params;
        const {type} = req.body;
        const allowedTypes = ["likes", "dislikes"];
        if (!allowedTypes.includes(type)) {
            const err = new Error("Disallowed reaction!")
            err.status = 403;
            throw err;
        }
        await updateComments(comments => {
            const comment = comments.find(item => item.commentId === commentId);
            if (!comment) {
                const err = new Error("Comment not found");
                err.status = 404;
                throw err;
            }
            const playerId = req.player.id;
            const oppositeType = type === "likes" ? "dislikes" : "likes";
            const indexOpposite = comment[oppositeType].findIndex(id => id === playerId);
            if(indexOpposite !== -1) {
                comment[oppositeType].splice(indexOpposite, 1);
            }
            const index = comment[type].findIndex(id => id === playerId);
            if(index !== -1) {
                comment[type].splice(index, 1);
            } else {
                comment[type].push(playerId);
            }
        });
        res.status(200).json({
            message: "Reaction successful"
        });
    } catch (err) {
        console.log(err);
        res.status(err.status || 500).json({
            message: err.message
        })
    }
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
        req.session.authVersion = player.authVersion ?? 0;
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
    if (req.session.authVersion !== (player.authVersion ?? 0)) {
        return res.status(401).json({
            message: "Session expired. Please log in again."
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
app.post("/api/changePassword", authenticate, passwordLimiter, async(req, res) => {
    const {oldPassword, newPassword, playerName} = req.body;
    const players = loadPlayers();
    if(!playerName) {
        if(typeof oldPassword !== "string" || typeof newPassword !== "string") {
            return res.status(400).json({
                message: "Invalid data type!"
            });
        }
        const player = players.find(player => player.id === req.player.id);
        if(!player) {
            return res.status(404).json({
                message: "Couldn't find the player"
            });
        }
        const passwordMatches = await bcrypt.compare(oldPassword, player.passwordHash);
        if(passwordMatches) {
            const newPasswordHash = await bcrypt.hash(newPassword, 12);
            player.passwordHash = newPasswordHash;
            player.authVersion = (player.authVersion ?? 0) + 1;
            savePlayers(players);
            return res.status(200).json({
                message: "Password changed!"
            });
        } else {
            return res.status(400).json({
                message: "Old password doesn't match"
            });
        }
    } else if(req.player.permissions === "admin" && typeof playerName === "string") {
        const generatePassword = generator.generate({
            length: 10,
            numbers: true,
            symbols: true
        });
        const player = players.find(player => player.name === playerName);
        if (!player) {
            return res.status(404).json({
                message: "Player not found"
            });
        }
        player.authVersion = (player.authVersion ?? 0) + 1;
        const newPasswordHash = await bcrypt.hash(generatePassword, 12);
        player.passwordHash = newPasswordHash;
        savePlayers(players);
        return res.status(200).json({
            message: "Password reset!",
            body: generatePassword
        });
    } else {
        res.status(403).json({
            message: "Invalid permissions"
        });
    }
});
app.post("/api/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                message: "Logout failed"
            });
        }
        res.clearCookie("connect.sid", {
            path: "/"
        });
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
app.put("/api/weekly", authenticate, (req, res) => {
    if(req.player.permissions !== "admin") {
        res.status(403).json({
            message: "Access denied"
        });
    }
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
app.put("/api/archive", authenticate, (req, res) => {
    if(req.player.permissions !== "admin") {
        res.status(403).json({
            message: "Access denied"
        });
    }
    const archive = req.body;
    saveArchive(archive);
    res.json({message: "Archive saved succesfully"});
});
//Running the server
app.listen(PORT, () => {
    console.log(`Serwer działa na http://localhost:${PORT}`);
});