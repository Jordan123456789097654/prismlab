# stage 1 – build
# Requires: Node 22, Rust (nightly), pnpm
#
# Layer order matters for caching. Anything that does not depend on the repo's
# files goes ABOVE `COPY . .`, so Docker reuses it when only code changes.
FROM node:22-bookworm-slim AS build

RUN apt-get update && apt-get install -y --no-install-recommends \
        curl ca-certificates build-essential git python3 python3-venv \
    && rm -rf /var/lib/apt/lists/*

# Install Rust. The stable toolchain is the default.
RUN curl https://sh.rustup.rs -sSf | sh -s -- -y --default-toolchain stable
ENV PATH="/root/.cargo/bin:${PATH}"

# Install pnpm (same version as the root packageManager pin)
RUN npm install -g pnpm@12.17.0

# The rewriter builds the standard library from source (-Z build-std), which
# needs the rust-src component on nightly. Install it explicitly.
RUN rustup toolchain install nightly --profile minimal -c rust-src -t wasm32-unknown-unknown

# The Rust tools that ./cv build needs. They are installed here, before the repo
# is copied, so this slow step is cached across builds. cv skips installing a
# tool when it is already on PATH, so these are the same versions it would use.
RUN cargo install wasm-bindgen-cli --version 0.2.105 \
 && cargo install wasm-opt --version 0.133.0 \
 && cargo install --git https://github.com/r58playz/wasm-snip

# MkDocs for the /docs site. Only the requirements file is copied here, so this
# layer stays cached until the docs dependencies change.
COPY requirements-docs.txt /tmp/requirements-docs.txt
RUN python3 -m venv /opt/docs && /opt/docs/bin/pip install -r /tmp/requirements-docs.txt

WORKDIR /app

# Copy the full repository (see .dockerignore for exclusions)
COPY . .

# Install Node dependencies
RUN pnpm install --frozen-lockfile

# Build all packages. CV_YES=1 lets cv install any missing tool without prompting.
RUN CV_YES=1 ./cv build

# Guarantee the runtime dirs exist even when the demo was not built
# or there are no addons committed. The server handles both cases gracefully.
RUN mkdir -p packages/demo/dist addons

# Build the docs site to docs-site/ (served at /docs/). --strict fails the build on warnings.
RUN /opt/docs/bin/mkdocs build --site-dir docs-site --strict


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

# Main website (served at /) and the docs site (served at /docs/)
COPY --from=build /app/site            ./site
COPY --from=build /app/docs-site       ./docs-site

# Browser demo built by vite (served at /browser)
COPY --from=build /app/packages/demo/dist ./packages/demo/dist

# Node modules needed at runtime; the only external import in server.js is
# @mercuryworkshop/wisp-js (dynamic, non-fatal when absent).
COPY --from=build /app/node_modules     ./node_modules

EXPOSE 8080
CMD ["node", "server.js"]
