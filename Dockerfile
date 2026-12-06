# stage 1 – build
# Requires: Node 22, Rust (nightly pulled from rust-toolchain.toml), pnpm
FROM node:22-bookworm-slim AS build

RUN apt-get update && apt-get install -y --no-install-recommends \
        curl ca-certificates build-essential git \
    && rm -rf /var/lib/apt/lists/*

# Install Rust. The stable toolchain is the default; the nightly toolchain and
# the wasm32-unknown-unknown target are auto-installed by packages/core/rewriter/
# rust-toolchain.toml the first time cargo runs during ./cv build.
RUN curl https://sh.rustup.rs -sSf | sh -s -- -y --default-toolchain stable
ENV PATH="/root/.cargo/bin:${PATH}"

# Install pnpm
RUN npm install -g pnpm@12.17.0

WORKDIR /app

# Copy the full repository (see .dockerignore for exclusions)
COPY . .

# Install Node dependencies
RUN pnpm install --frozen-lockfile

# The rewriter builds the standard library from source (-Z build-std), which
# needs the rust-src component on nightly. Install it explicitly.
RUN rustup toolchain install nightly --profile minimal -c rust-src -t wasm32-unknown-unknown

# Build all packages.
# CV_YES=1 allows cv to install missing cargo tools without prompting
# (wasm-bindgen-cli 0.2.105, wasm-opt, wasm-snip); they are fetched once
# and cached in the Cargo registry inside this layer.
RUN CV_YES=1 ./cv build

# Guarantee the runtime dirs exist even when the demo was not built
# or there are no addons committed. The server handles both cases gracefully.
RUN mkdir -p packages/demo/dist addons


# stage 2 – runtime
FROM node:22-bookworm-slim AS runtime

ENV NODE_ENV=production

WORKDIR /app

# Server code and configuration
COPY --from=build /app/server           ./server
COPY --from=build /app/server.js        ./server.js
COPY --from=build /app/package.json     ./package.json
COPY --from=build /app/prismlab.config.txt ./prismlab.config.txt
COPY --from=build /app/blocklist.txt    ./blocklist.txt

# Addons directory (may be empty; the server logs "0 addons loaded" and continues)
COPY --from=build /app/addons           ./addons

# Demo frontend built by vite (served at /; a missing dist is handled by the server)
COPY --from=build /app/packages/demo/dist ./packages/demo/dist

# Node modules needed at runtime; the only external import in server.js is
# @mercuryworkshop/wisp-js (dynamic, non-fatal when absent).
COPY --from=build /app/node_modules     ./node_modules

EXPOSE 8080
CMD ["node", "server.js"]
