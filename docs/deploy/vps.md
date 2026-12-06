# Running on a VPS or with Docker

Use this guide to run PrismLab on your own Linux server (a VPS), or on any machine you control.

## Requirements

- A Linux server with at least 1 GB of memory.
- Node.js 22 and pnpm installed.
- Rust installed, for the rewriter build.
- A domain name, if you want HTTPS.

## Install and build

```bash
git clone https://github.com/Jordan123456789097654/prismlab.git
cd prismlab
./cv build
```

## Run with systemd

Create `/etc/systemd/system/prismlab.service`:

```ini
[Unit]
Description=PrismLab
After=network.target

[Service]
WorkingDirectory=/opt/prismlab
ExecStart=/usr/bin/node server.js
Restart=on-failure
Environment=NODE_ENV=production
User=prism

[Install]
WantedBy=multi-user.target
```

Then start it:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now prismlab
sudo systemctl status prismlab
```

## Put it behind HTTPS

Use a reverse proxy such as Caddy, which gets certificates automatically.

`/etc/caddy/Caddyfile`:

```text
prism.example.com {
  reverse_proxy 127.0.0.1:8080
}
```

Set `host = 127.0.0.1` in the config so PrismLab listens only on the local machine. Caddy handles outside connections.

## Docker

A sample `Dockerfile` for a production image:

```dockerfile
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y curl build-essential && rm -rf /var/lib/apt/lists/*
RUN curl https://sh.rustup.rs -sSf | sh -s -- -y
ENV PATH="/root/.cargo/bin:${PATH}"
WORKDIR /app
COPY . .
RUN ./cv build
EXPOSE 8080
CMD ["node", "server.js"]
```

Build and run:

```bash
docker build -t prismlab .
docker run -p 8080:8080 -v $(pwd)/prismlab.config.txt:/app/prismlab.config.txt prismlab
```

## Updating

```bash
cd /opt/prismlab
git pull
./cv build
sudo systemctl restart prismlab
```

## Firewall

Open only the ports you need: 80 and 443 for the reverse proxy. Keep 8080 closed to the internet.

```bash
sudo ufw allow 80
sudo ufw allow 443
```

## Logs

```bash
journalctl -u prismlab -f
```
