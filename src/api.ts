import { Hono } from "hono";
import { bearerAuth } from "hono/bearer-auth";
import * as si from "systeminformation";
import {
  listServices,
  restartService,
  stopService,
  getServiceLogs,
} from "./lib/process-manager.js";
import { safeExec } from "./lib/shell.js";
import { config } from "./config.js";

export function createApi(token: string): Hono {
  const app = new Hono();

  // Health check (no auth)
  app.get("/ping", (c) => c.json({ status: "ok" }));

  // Auth — all other routes require Bearer token
  app.use("/*", bearerAuth({ token }));

  // System
  app.get("/status", async (c) => {
    const [cpu, mem, time, load] = await Promise.all([
      si.cpu(),
      si.mem(),
      si.time(),
      si.currentLoad(),
    ]);

    return c.json({
      hostname: (await si.osInfo()).hostname,
      cpu_load: `${load.currentLoad.toFixed(1)}%`,
      memory_used: `${((mem.used / mem.total) * 100).toFixed(1)}%`,
      memory_total_gb: (mem.total / 1073741824).toFixed(1),
      uptime_seconds: time.uptime,
    });
  });

  app.get("/disk", async (c) => {
    const disks = await si.fsSize();
    return c.json(
      disks
        .filter((d) => d.size > 0)
        .map((d) => ({
          mount: d.mount,
          used_gb: (d.used / 1073741824).toFixed(1),
          total_gb: (d.size / 1073741824).toFixed(1),
          use_percent: d.use.toFixed(1),
        }))
    );
  });

  app.get("/ip", async (c) => {
    const result = await safeExec("curl", ["-s", "https://ifconfig.me"], {
      timeout: 10_000,
    });
    return c.json({ ip: result.stdout.trim() });
  });

  // Services
  app.get("/services", async (c) => {
    try {
      const services = await listServices();
      return c.json(services);
    } catch (err) {
      return c.json({ error: String(err) }, 500);
    }
  });

  app.post("/services/:name/restart", async (c) => {
    try {
      const msg = await restartService(c.req.param("name"));
      return c.json({ message: msg });
    } catch (err) {
      return c.json({ error: String(err) }, 500);
    }
  });

  app.post("/services/:name/stop", async (c) => {
    try {
      const msg = await stopService(c.req.param("name"));
      return c.json({ message: msg });
    } catch (err) {
      return c.json({ error: String(err) }, 500);
    }
  });

  app.get("/services/:name/logs", async (c) => {
    const lines = parseInt(c.req.query("lines") ?? "") || config.log_lines;
    try {
      const logs = await getServiceLogs(c.req.param("name"), lines);
      return c.json({ logs });
    } catch (err) {
      return c.json({ error: String(err) }, 500);
    }
  });

  // Deploy
  app.post("/deploy/:repo", async (c) => {
    const repo = config.repos.find((r) => r.name === c.req.param("repo"));
    if (!repo) {
      return c.json({ error: `Unknown repo: ${c.req.param("repo")}` }, 404);
    }

    const steps: string[] = [];

    // Pull
    const pull = await safeExec("git", ["pull"], { cwd: repo.path, timeout: 30_000 });
    if (pull.exitCode !== 0) {
      return c.json({ error: "Pull failed", details: pull.stderr }, 500);
    }
    steps.push(`Pulled: ${pull.stdout.trim()}`);

    // Build
    if (repo.build_command) {
      const [cmd, ...args] = repo.build_command.split(/\s+/);
      const build = await safeExec(cmd, args, { cwd: repo.path, timeout: 120_000 });
      if (build.exitCode !== 0) {
        return c.json({ error: "Build failed", details: build.stderr }, 500);
      }
      steps.push("Build complete");
    }

    // Restart
    if (repo.service) {
      try {
        await restartService(repo.service);
        steps.push(`Restarted ${repo.service}`);
      } catch (err) {
        return c.json({ error: `Restart failed: ${err}`, steps }, 500);
      }
    }

    return c.json({ message: "Deploy complete", steps });
  });

  return app;
}
