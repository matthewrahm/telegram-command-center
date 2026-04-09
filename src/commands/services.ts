import { Context } from "telegraf";
import {
  listServices,
  restartService,
  getServiceLogs,
  stopService,
} from "../lib/process-manager.js";
import { config } from "../config.js";

export async function servicesCommand(ctx: Context) {
  try {
    const services = await listServices();

    if (services.length === 0) {
      await ctx.reply("No PM2 services running.");
      return;
    }

    const lines = services.map((s) => {
      const icon = s.status === "online" ? "●" : "○";
      return [
        `${icon} <b>${s.name}</b> [${s.status}]`,
        `   PID: ${s.pid} | CPU: ${s.cpu} | Mem: ${s.memory}`,
        `   Uptime: ${s.uptime}`,
      ].join("\n");
    });

    const msg = [`<b>PM2 Services</b>`, ``, ...lines].join("\n");
    await ctx.reply(msg, { parse_mode: "HTML" });
  } catch (err) {
    await ctx.reply(`Error: ${err instanceof Error ? err.message : String(err)}`);
  }
}

export async function restartCommand(ctx: Context) {
  const text = (ctx.message && "text" in ctx.message ? ctx.message.text : "") ?? "";
  const name = text.split(/\s+/)[1];

  if (!name) {
    await ctx.reply("Usage: /restart <service_name>");
    return;
  }

  try {
    const msg = await restartService(name);
    await ctx.reply(msg);
  } catch (err) {
    await ctx.reply(`Error: ${err instanceof Error ? err.message : String(err)}`);
  }
}

export async function logsCommand(ctx: Context) {
  const text = (ctx.message && "text" in ctx.message ? ctx.message.text : "") ?? "";
  const parts = text.split(/\s+/);
  const name = parts[1];
  const lines = parseInt(parts[2] ?? "") || config.log_lines;

  if (!name) {
    await ctx.reply("Usage: /logs <service_name> [lines]");
    return;
  }

  try {
    const logs = await getServiceLogs(name, lines);
    await ctx.reply(`<pre>${escapeHtml(logs)}</pre>`, { parse_mode: "HTML" });
  } catch (err) {
    await ctx.reply(`Error: ${err instanceof Error ? err.message : String(err)}`);
  }
}

export async function stopCommand(ctx: Context) {
  const text = (ctx.message && "text" in ctx.message ? ctx.message.text : "") ?? "";
  const name = text.split(/\s+/)[1];

  if (!name) {
    await ctx.reply("Usage: /stop <service_name>");
    return;
  }

  try {
    const msg = await stopService(name);
    await ctx.reply(msg);
  } catch (err) {
    await ctx.reply(`Error: ${err instanceof Error ? err.message : String(err)}`);
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
