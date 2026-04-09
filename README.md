# Telegram Command Center

A Telegram bot for remote server management. Control your services, monitor system health, and deploy code — all from your phone.

## Features

- **System Monitoring** — CPU, memory, disk, uptime, public IP
- **Service Management** — List, restart, stop, and tail logs for PM2 services
- **Deploy Pipeline** — Git pull + build + restart in one command
- **Auth** — Whitelist by Telegram user ID, rejects everyone else
- **Safe Execution** — All shell commands use `execFile` (no shell injection)

## Commands

| Command | Description |
|---------|-------------|
| `/status` | System overview (CPU, memory, uptime) |
| `/disk` | Disk usage breakdown |
| `/ip` | Public IP address |
| `/ping` | Health check |
| `/services` | List PM2 services with status |
| `/restart <name>` | Restart a PM2 service |
| `/stop <name>` | Stop a PM2 service |
| `/logs <name> [lines]` | View service logs |
| `/pull <repo>` | Git pull a configured repo |
| `/deploy <repo>` | Pull + build + restart |

## Setup

### 1. Create a Telegram Bot

Message [@BotFather](https://t.me/BotFather) on Telegram, create a bot, and copy the token.

### 2. Get Your Telegram User ID

Message [@userinfobot](https://t.me/userinfobot) to get your numeric user ID.

### 3. Configure

```bash
cp .env.example .env
# Edit .env with your bot token
```

Edit `config.yaml` with your user ID, services, and repos:

```yaml
allowed_users:
  - 123456789  # Your Telegram user ID

services:
  - name: my-app
    description: My application

repos:
  - name: my-app
    path: /home/user/my-app
    service: my-app
    build_command: npm run build
```

### 4. Install & Run

```bash
npm install
npm run build
npm start
```

### 5. Run with PM2 (recommended)

```bash
pm2 start dist/index.js --name command-center
pm2 save
```

## Development

```bash
npm run dev  # Watches for changes and restarts
```

## Tech Stack

- TypeScript + Node.js
- [Telegraf](https://telegraf.js.org/) — Telegram bot framework
- [systeminformation](https://systeminformation.io/) — System metrics
- PM2 — Process management

## License

MIT
