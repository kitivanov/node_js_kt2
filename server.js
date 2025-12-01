const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const path = require("path");

const app = express();

app.use(express.static(path.join(__dirname, "public")));

const server = http.createServer(app);

const wss = new WebSocket.Server({ server });

let users = {};

function broadcast(data, except = null) {
    wss.clients.forEach(client => {
        if (client !== except && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    });
}

wss.on("connection", (ws) => {
    ws.send(JSON.stringify({ type: "request_name" }));

    ws.on("message", (message) => {
        const data = JSON.parse(message);

        if (data.type === "set_name") {
            users[ws] = { name: data.name, color: data.color };
            console.log("Новый пользователь:", data.name);

            const names = Object.values(users).map(u => u.name);
            ws.send(JSON.stringify({
                type: "system",
                text: names.length === 1
                    ? "Добро пожаловать. Вы первый в чате."
                    : "Добро пожаловать. В чате уже: " + names.join(", ")
            }));

            broadcast({
                type: "system",
                text: `К нам присоединился ${data.name}`
            }, ws);

            return;
        }

        if (data.type === "message") {
            const user = users[ws];
            if (!user) return;

            broadcast({
                type: "message",
                name: user.name,
                color: user.color,
                text: data.text
            });
        }
    });

    ws.on("close", () => {
        if (users[ws]) {
            broadcast({
                type: "system",
                text: `${users[ws].name} нас покинул.`
            });
            delete users[ws];
        }
    });
});

server.listen(3000, () => {
    console.log("HTTP сервер на http://localhost:3000");
    console.log("WS сервер на ws://localhost:3000");
});
