import "dotenv/config";
import { serve } from "@hono/node-server";
import { createBot } from "./bot.js";
import { createApi } from "./api.js";

const botToken = process.env.BOT_TOKEN;
const apiToken = process.env.API_TOKEN;
const apiPort = parseInt(process.env.API_PORT ?? "7070");

if (!botToken) {
  console.error("BOT_TOKEN is required. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

if (!apiToken) {
  console.error("API_TOKEN is required. Add it to your .env file.");
  process.exit(1);
}

// Start Telegram bot
const bot = createBot(botToken);
bot.launch(() => {
  console.log("Telegram bot is running.");
});

// Start HTTP API
const api = createApi(apiToken);
serve({ fetch: api.fetch, port: apiPort }, () => {
  console.log(`API server is running on port ${apiPort}.`);
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
