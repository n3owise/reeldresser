#!/usr/bin/env bash
# reeldresser setup. Safe to run again. Installs only inside the skill folder
# (.venv, node_modules) plus the usual temp and browser caches.
#   setup.sh           install what is missing, then print a summary
#   setup.sh --check   change nothing, only print the summary
# Exit code: 0 = ready, 1 = something required is missing, 2 = bad option.
set -u

CHECK=0
case "${1:-}" in
  "") ;;
  --check) CHECK=1 ;;
  -h|--help) sed -n '2,6p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
  *) echo "Unknown option: $1 (use --check or no option)" >&2; exit 2 ;;
esac

SKILL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)" || exit 1
cd "$SKILL" || exit 1
VENV="$SKILL/.venv"
VPY="$VENV/bin/python"
OS="$(uname -s)"
READY=""; MISSING=""; NOTES=""
NL='
'
ok()   { READY="${READY}  ready    $1${NL}"; }
miss() { MISSING="${MISSING}  MISSING  $1${NL}"; }
note() { NOTES="${NOTES}  note     $1${NL}"; }
have() { command -v "$1" >/dev/null 2>&1; }
say()  { printf '%s\n' "$*"; }

case "$OS" in
  Darwin|Linux) ;;
  *) say "reeldresser runs on macOS and Linux. On Windows, install WSL (wsl --install) and run this inside it."; exit 1 ;;
esac

hint() { # hint <mac command> <debian command>
  if [ "$OS" = Darwin ]; then printf '%s' "$1"; else printf '%s' "$2"; fi
}

# ---------- system tools: checked, never installed ----------
if have ffmpeg && have ffprobe; then
  if ffmpeg -hide_banner -encoders 2>/dev/null | grep libx264 >/dev/null; then ok "ffmpeg + ffprobe"
  else miss "ffmpeg has no libx264 encoder. Install a full build: $(hint 'brew install ffmpeg' 'sudo apt install ffmpeg')"; fi
else
  miss "ffmpeg/ffprobe. Install: $(hint 'brew install ffmpeg' 'sudo apt install ffmpeg  (Fedora: sudo dnf install ffmpeg-free; Arch: sudo pacman -S ffmpeg)')"
fi

NODE_OK=0
NODE_HINT="$(hint 'brew install node' 'see https://nodejs.org/en/download (distro packages are often too old)')"
if have node; then
  NV="$(node -p 'process.versions.node' 2>/dev/null)"
  if [ "${NV%%.*}" -ge 18 ] 2>/dev/null; then
    if have npm; then NODE_OK=1; ok "node $NV"; else miss "npm (node $NV is present). Install: $NODE_HINT"; fi
  else miss "node 18 or later (found ${NV:-unknown}). Install: $NODE_HINT"; fi
else miss "node 18 or later. Install: $NODE_HINT"; fi

py_ok() { "$1" -c 'import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)' >/dev/null 2>&1; }
# Versions with ready-made packages first; a very new Python may lack them.
PY=""
for c in python3.12 python3.11 python3.10 python3.13 python3 python; do
  if have "$c" && py_ok "$c"; then PY="$(command -v "$c")"; break; fi
done
HAVE_UV=0; have uv && HAVE_UV=1

# ---------- Python environment ----------
VENV_OK=0
if [ -x "$VPY" ] && py_ok "$VPY"; then VENV_OK=1; fi
if [ $VENV_OK = 0 ] && [ $CHECK = 0 ]; then
  say "Creating Python environment..."
  if [ $HAVE_UV = 1 ]; then
    # uses an installed 3.12, or lets uv fetch its own private copy
    uv venv --clear --python 3.12 "$VENV" || { [ -n "$PY" ] && uv venv --clear --python "$PY" "$VENV"; }
  elif [ -n "$PY" ]; then
    "$PY" -m venv --clear "$VENV" || say "venv failed. On Debian/Ubuntu: sudo apt install python3-venv"
  fi
  [ -x "$VPY" ] && py_ok "$VPY" && VENV_OK=1
fi
if [ $VENV_OK = 1 ]; then ok "python $("$VPY" -c 'import platform; print(platform.python_version())') in .venv"
elif [ -z "$PY" ] && [ $HAVE_UV = 0 ]; then
  miss "python 3.10 or later. Install: $(hint 'brew install python@3.12' 'sudo apt install python3 python3-venv')"
elif [ $CHECK = 1 ]; then miss "Python environment (.venv). Run setup.sh"
else miss "Python environment could not be created, see the messages above"; fi

if [ $VENV_OK = 1 ] && [ ! -f requirements.txt ]; then miss "requirements.txt is not in the skill folder; reinstall the skill"
elif [ $VENV_OK = 1 ]; then
  STAMP="$VENV/.requirements.installed"
  if ! cmp -s requirements.txt "$STAMP" && [ $CHECK = 0 ]; then
    say "Installing Python packages..."
    if [ $HAVE_UV = 1 ]; then uv pip install --python "$VPY" -r requirements.txt
    else "$VPY" -m pip install --disable-pip-version-check -r requirements.txt; fi && cp requirements.txt "$STAMP"
  fi
  if cmp -s requirements.txt "$STAMP"; then ok "Python packages"
  else miss "Python packages$([ $CHECK = 1 ] && printf '. Run setup.sh' || printf ' failed to install, see the messages above')"; fi
fi

# ---------- Node packages and browser ----------
pw_ready() { # launches Chromium once, so missing Linux libraries are caught too
  node --input-type=module -e 'import { chromium } from "playwright"; const b = await chromium.launch(); await b.close();' >/dev/null 2>&1
}
if [ $NODE_OK = 1 ]; then
  if [ ! -f package.json ]; then miss "package.json is not in the skill folder; reinstall the skill"
  else
    if [ $CHECK = 0 ] && ! npm ls --depth=0 >/dev/null 2>&1; then
      say "Installing Node packages..."; npm install --no-audit --no-fund
    fi
    if npm ls --depth=0 >/dev/null 2>&1 && [ -d node_modules/playwright ]; then
      ok "Node packages"
      if ! pw_ready && [ $CHECK = 0 ]; then
        say "Installing Chromium for Playwright..."; ./node_modules/.bin/playwright install chromium
      fi
      if pw_ready; then ok "Playwright Chromium"
      elif [ $CHECK = 1 ]; then miss "Playwright Chromium. Run setup.sh"
      else miss "Chromium does not start. $(hint 'Run setup.sh again' "In \"$SKILL\" run: sudo npx playwright install-deps chromium")"; fi
    else miss "Node packages$([ $CHECK = 1 ] && printf '. Run setup.sh' || printf ' failed to install, see the messages above')"; fi
  fi
fi

# ---------- macOS cutout helper (optional) ----------
# matte.py compiles and caches the helper itself; building it here saves time later and shows errors early.
if [ "$OS" = Darwin ] && [ -f scripts/matte_mac.swift ]; then
  SLOW="the slower rembg cutout is used. For the fast one: xcode-select --install, then setup.sh"
  if ! xcrun --find swiftc >/dev/null 2>&1; then note "no Swift compiler; $SLOW"
  elif [ $CHECK = 1 ]; then ok "Swift compiler for the macOS cutout helper"
  elif [ $VENV_OK = 1 ]; then
    say "Compiling the macOS cutout helper..."
    if (cd scripts && PYTHONDONTWRITEBYTECODE=1 "$VPY" -c 'import matte; matte.Vision((64, 64)).close()'); then ok "macOS cutout helper (Apple Vision)"
    else note "the macOS cutout helper did not compile; $SLOW"; fi
  fi
fi

say ""
say "reeldresser setup: $SKILL"
printf '%s%s%s' "$READY" "$MISSING" "$NOTES"
if [ -n "$MISSING" ]; then say "NOT READY: fix the MISSING lines, then run setup.sh again."; exit 1; fi
say "READY"
