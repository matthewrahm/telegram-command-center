import { safeExec } from "./shell.js";

const PM2 = "/opt/homebrew/bin/pm2";

export interface ServiceInfo {
  name: string;
  status: string;
  cpu: string;
  memory: string;
  uptime: string;
  pid: string;
}

export async function listServices(): Promise<ServiceInfo[]> {
  const result = await safeExec(PM2, ["jlist"], { timeout: 10_000 });

  if (result.exitCode !== 0) {
    throw new Error(`PM2 error: ${result.stderr}`);
  }

  try {
    // pm2 jlist may include non-JSON preamble — find the JSON array
    const jsonStart = result.stdout.indexOf("[");
    const jsonStr = jsonStart >= 0 ? result.stdout.slice(jsonStart) : result.stdout;
    const processes = JSON.parse(jsonStr);
    return processes.map((p: Record<string, unknown>) => {
      const env = p.pm2_env as Record<string, unknown>;
      const monit = p.monit as Record<string, number>;

      const uptimeMs = env.pm_uptime as number;
      const uptime = uptimeMs
        ? formatUptime(Date.now() - uptimeMs)
        : "N/A";

      return {
        name: p.name as string,
        status: env.status as string,
        cpu: `${monit.cpu ?? 0}%`,
        memory: `${((monit.memory ?? 0) / 1048576).toFixed(1)} MB`,
        uptime,
        pid: String(p.pid ?? "N/A"),
      };
    });
  } catch {
    throw new Error(`Failed to parse PM2 output: ${result.stdout.slice(0, 200)}`);
  }
}

export async function restartService(name: string): Promise<string> {
  const result = await safeExec(PM2, ["restart", name], { timeout: 15_000 });

  if (result.exitCode !== 0) {
    throw new Error(`Failed to restart ${name}: ${result.stderr}`);
  }

  return `Service "${name}" restarted successfully.`;
}

export async function getServiceLogs(
  name: string,
  lines: number
): Promise<string> {
  const result = await safeExec(PM2, ["logs", name, "--nostream", "--lines", String(lines)], {
    timeout: 10_000,
  });

  const output = (result.stdout + "\n" + result.stderr).trim();
  return output || "No logs available.";
}

export async function stopService(name: string): Promise<string> {
  const result = await safeExec(PM2, ["stop", name], { timeout: 15_000 });

  if (result.exitCode !== 0) {
    throw new Error(`Failed to stop ${name}: ${result.stderr}`);
  }

  return `Service "${name}" stopped.`;
}

function formatUptime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}
