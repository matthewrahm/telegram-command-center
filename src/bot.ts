import { Telegraf } from "telegraf";
import { authMiddleware } from "./auth.js";
import { statusCommand, diskCommand, ipCommand, pingCommand } from "./commands/system.js";
import { servicesCommand, restartCommand, logsCommand, stopCommand } from "./commands/services.js";
import { pullCommand, deployCommand } from "./commands/deploy.js";

export function createBot(token: string): Telegraf {
  const bot = new Telegraf(token);

  // Auth — reject unauthorized users before any command runs
  bot.use(authMiddleware);

  // Help
  bot.command("start", (ctx) =>
    ctx.reply(
      [
        "<b>Command Center</b>",
        "",
        "<b>System</b>",
        "/status — System overview",
        "/disk — Disk usage",
        "/ip — Public IP",
        "/ping — Health check",
        "",
        "<b>Services (PM2)</b>",
        "/services — List all services",
        "/restart &lt;name&gt; — Restart a service",
        "/stop &lt;name&gt; — Stop a service",
        "/logs &lt;name&gt; [lines] — View logs",
        "",
        "<b>Deploy</b>",
        "/pull &lt;repo&gt; — Git pull",
        "/deploy &lt;repo&gt; — Pull + build + restart",
      ].join("\n"),
      { parse_mode: "HTML" }
    )
  );

  bot.command("help", (ctx) => ctx.reply("Use /start to see all commands."));

  // System
  bot.command("status", statusCommand);
  bot.command("disk", diskCommand);
  bot.command("ip", ipCommand);
  bot.command("ping", pingCommand);

  // Services
  bot.command("services", servicesCommand);
  bot.command("restart", restartCommand);
  bot.command("stop", stopCommand);
  bot.command("logs", logsCommand);

  // Deploy
  bot.command("pull", pullCommand);
  bot.command("deploy", deployCommand);

  return bot;
}
