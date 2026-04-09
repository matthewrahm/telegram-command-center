import { Context } from "telegraf";
import * as si from "systeminformation";
import { safeExec } from "../lib/shell.js";

export async function statusCommand(ctx: Context) {
  const [cpu, mem, osInfo, time, load] = await Promise.all([
    si.cpu(),
    si.mem(),
    si.osInfo(),
    si.time(),
    si.currentLoad(),
  ]);

  const uptimeDays = Math.floor(time.uptime / 86400);
  const uptimeHours = Math.floor((time.uptime % 86400) / 3600);
  const uptimeMins = Math.floor((time.uptime % 3600) / 60);

  const usedMem = ((mem.used / mem.total) * 100).toFixed(1);
  const totalMem = (mem.total / 1073741824).toFixed(1);

  const msg = [
    `<b>System Status</b>`,
    ``,
    `<b>Host:</b> ${osInfo.hostname}`,
    `<b>OS:</b> ${osInfo.distro} ${osInfo.release}`,
    `<b>CPU:</b> ${cpu.manufacturer} ${cpu.brand}`,
    `<b>CPU Load:</b> ${load.currentLoad.toFixed(1)}%`,
    `<b>Memory:</b> ${usedMem}% of ${totalMem} GB`,
    `<b>Uptime:</b> ${uptimeDays}d ${uptimeHours}h ${uptimeMins}m`,
  ].join("\n");

  await ctx.reply(msg, { parse_mode: "HTML" });
}

export async function diskCommand(ctx: Context) {
  const disks = await si.fsSize();

  const lines = disks
    .filter((d) => d.size > 0)
    .map((d) => {
      const used = (d.used / 1073741824).toFixed(1);
      const total = (d.size / 1073741824).toFixed(1);
      return `<b>${d.mount}</b>: ${used}/${total} GB (${d.use.toFixed(1)}%)`;
    });

  const msg = [`<b>Disk Usage</b>`, ``, ...lines].join("\n");
  await ctx.reply(msg, { parse_mode: "HTML" });
}

export async function ipCommand(ctx: Context) {
  const result = await safeExec("curl", ["-s", "https://ifconfig.me"], {
    timeout: 10_000,
  });

  if (result.exitCode === 0) {
    await ctx.reply(`<b>Public IP:</b> <code>${result.stdout.trim()}</code>`, {
      parse_mode: "HTML",
    });
  } else {
    await ctx.reply("Failed to fetch public IP.");
  }
}

export async function pingCommand(ctx: Context) {
  await ctx.reply("Pong! Bot is alive.");
}
