#!/usr/bin/env sh
set -e

NODE_VERSION="${NODE_VERSION:-22.12.0}"
PROJECT_ROOT="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
RUNTIME_DIR="$PROJECT_ROOT/.runtime"
NODE_DIR="$RUNTIME_DIR/node"
NODE_BIN="$NODE_DIR/bin/node"
NPM_BIN="$NODE_DIR/bin/npm"

if [ ! -x "$NODE_BIN" ]; then
  OS="$(uname -s)"
  ARCH="$(uname -m)"

  case "$OS" in
    Linux)  NODE_OS="linux" ;;
    Darwin) NODE_OS="darwin" ;;
    *)
      echo "[mcprobe] Unsupported OS: $OS" >&2
      exit 1
      ;;
  esac

  case "$ARCH" in
    x86_64|amd64)  NODE_ARCH="x64" ;;
    aarch64|arm64) NODE_ARCH="arm64" ;;
    *)
      echo "[mcprobe] Unsupported architecture: $ARCH" >&2
      exit 1
      ;;
  esac

  ARCHIVE_NAME="node-v${NODE_VERSION}-${NODE_OS}-${NODE_ARCH}"
  TAR_URL="https://nodejs.org/dist/v${NODE_VERSION}/${ARCHIVE_NAME}.tar.xz"
  EXT="tar.xz"

  if ! command -v xz >/dev/null 2>&1; then
    TAR_URL="https://nodejs.org/dist/v${NODE_VERSION}/${ARCHIVE_NAME}.tar.gz"
    EXT="tar.gz"
  fi

  TEMP_ARCHIVE="$RUNTIME_DIR/${ARCHIVE_NAME}.${EXT}"
  mkdir -p "$RUNTIME_DIR"

  echo "[mcprobe] Downloading portable Node.js v${NODE_VERSION} (${NODE_OS}-${NODE_ARCH})..."
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL "$TAR_URL" -o "$TEMP_ARCHIVE"
  elif command -v wget >/dev/null 2>&1; then
    wget -qO "$TEMP_ARCHIVE" "$TAR_URL"
  else
    echo "[mcprobe] Neither curl nor wget is available to download Node.js." >&2
    exit 1
  fi

  echo "[mcprobe] Extracting into .runtime/node..."
  if [ "$EXT" = "tar.xz" ]; then
    tar -xJf "$TEMP_ARCHIVE" -C "$RUNTIME_DIR"
  else
    tar -xzf "$TEMP_ARCHIVE" -C "$RUNTIME_DIR"
  fi
  rm -f "$TEMP_ARCHIVE"
  rm -rf "$NODE_DIR"
  mv "$RUNTIME_DIR/$ARCHIVE_NAME" "$NODE_DIR"
else
  echo "[mcprobe] Portable Node.js already present at .runtime/node"
fi

export PATH="$NODE_DIR/bin:$PATH"

echo "[mcprobe] Node.js version: $("$NODE_BIN" -v)"
echo "[mcprobe] Installing local dependencies (node_modules)..."
(cd "$PROJECT_ROOT" && "$NPM_BIN" install --no-audit --no-fund)

echo ""
echo "[mcprobe] Setup complete! You can now run:"
echo "  ./mcprobe account login"
echo "  ./mcprobe launch play.example.com"
