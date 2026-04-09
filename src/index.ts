import "dotenv/config";
import { createBot } from "./bot.js";

const token = process.env.BOT_TOKEN;

if (!token) {
  console.error("BOT_TOKEN is required. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

const bot = createBot(token);

bot.launch(() => {
  console.log("Command Center bot is running.");
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
