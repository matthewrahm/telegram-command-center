import { Context } from "telegraf";
import { config } from "../config.js";
import { safeExec } from "../lib/shell.js";
import { restartService } from "../lib/process-manager.js";

export async function pullCommand(ctx: Context) {
  const text = (ctx.message && "text" in ctx.message ? ctx.message.text : "") ?? "";
  const name = text.split(/\s+/)[1];

  if (!name) {
    const repoNames = config.repos.map((r) => r.name).join(", ");
    await ctx.reply(
      `Usage: /pull <repo>\nAvailable: ${repoNames || "none configured"}`
    );
    return;
  }

  const repo = config.repos.find((r) => r.name === name);
  if (!repo) {
    await ctx.reply(`Unknown repo: "${name}"`);
    return;
  }

  await ctx.reply(`Pulling ${repo.name}...`);

  const result = await safeExec("git", ["pull"], {
    cwd: repo.path,
    timeout: 30_000,
  });

  if (result.exitCode !== 0) {
    await ctx.reply(`Pull failed:\n<pre>${escapeHtml(result.stderr)}</pre>`, {
      parse_mode: "HTML",
    });
    return;
  }

  await ctx.reply(`<pre>${escapeHtml(result.stdout)}</pre>`, {
    parse_mode: "HTML",
  });
}

export async function deployCommand(ctx: Context) {
  const text = (ctx.message && "text" in ctx.message ? ctx.message.text : "") ?? "";
  const name = text.split(/\s+/)[1];

  if (!name) {
    const repoNames = config.repos.map((r) => r.name).join(", ");
    await ctx.reply(
      `Usage: /deploy <repo>\nAvailable: ${repoNames || "none configured"}`
    );
    return;
  }

  const repo = config.repos.find((r) => r.name === name);
  if (!repo) {
    await ctx.reply(`Unknown repo: "${name}"`);
    return;
  }

  // Step 1: Pull
  await ctx.reply(`Deploying ${repo.name}...\n\n[1/3] Pulling...`);

  const pull = await safeExec("git", ["pull"], {
    cwd: repo.path,
    timeout: 30_000,
  });

  if (pull.exitCode !== 0) {
    await ctx.reply(`Deploy failed at pull:\n<pre>${escapeHtml(pull.stderr)}</pre>`, {
      parse_mode: "HTML",
    });
    return;
  }

  // Step 2: Build (if configured)
  if (repo.build_command) {
    await ctx.reply(`[2/3] Building...`);

    const [cmd, ...args] = repo.build_command.split(/\s+/);
    const build = await safeExec(cmd, args, {
      cwd: repo.path,
      timeout: 120_000,
    });

    if (build.exitCode !== 0) {
      await ctx.reply(
        `Deploy failed at build:\n<pre>${escapeHtml(build.stderr)}</pre>`,
        { parse_mode: "HTML" }
      );
      return;
    }
  } else {
    await ctx.reply(`[2/3] No build command configured, skipping.`);
  }

  // Step 3: Restart service (if configured)
  if (repo.service) {
    await ctx.reply(`[3/3] Restarting ${repo.service}...`);

    try {
      await restartService(repo.service);
      await ctx.reply(`Deploy complete! ${repo.service} is running.`);
    } catch (err) {
      await ctx.reply(
        `Deploy warning: code updated but restart failed:\n${err instanceof Error ? err.message : String(err)}`
      );
    }
  } else {
    await ctx.reply(`Deploy complete! (no service to restart)`);
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
