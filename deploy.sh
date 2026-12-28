#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

PROJECT="${BECOME_ROOT:-/home/amahle-bilikwa/become}"
ZIP=""
INSTALL_ONLY=false

for arg in "$@"; do
  case "$arg" in
    --install-only) INSTALL_ONLY=true ;;
    --help|-h)
      printf 'Usage: bash deploy.sh [path/to/become-v2.zip] [--install-only]\n'
      exit 0 ;;
    *) [[ -z "$ZIP" ]] || { echo 'Provide only one ZIP path.' >&2; exit 1; }; ZIP="$arg" ;;
  esac
done

die() { printf 'Error: %s\n' "$*" >&2; exit 1; }
require() { command -v "$1" >/dev/null 2>&1 || die "Install $1 first."; }
SCRIPT="$(realpath "${BASH_SOURCE[0]}")"
TEMP="$(mktemp -d)"
trap 'rm -rf -- "$TEMP"' EXIT
mkdir -p "$PROJECT"

# Install V2 directly at the existing project root, without touching V1's
# backend, web, mobile or SQLite database.
if [[ -z "$ZIP" && ( ! -f "$PROJECT/vercel.json" || ! -f "$PROJECT/public/src/main.js" ) ]]; then
  ZIP="$HOME/Downloads/become-v2.zip"
fi

APP_ENTRIES=(api server public scripts tests package.json vercel.json README.md .env.example)
if [[ -n "$ZIP" ]]; then
  require unzip
  ZIP="$(realpath "$ZIP")"
  [[ -f "$ZIP" ]] || die "ZIP not found: $ZIP"
  echo "Extracting $ZIP"
  unzip -q "$ZIP" -d "$TEMP/extracted"
  SOURCE="$TEMP/extracted/become-v2"
  for entry in "${APP_ENTRIES[@]}"; do
    [[ -e "$SOURCE/$entry" ]] || die "Expected V2 entry missing: $entry"
  done
  BACKUP="$(mktemp -d "${TMPDIR:-/tmp}/become-backup.XXXXXXXX")"
  # Back up only files/directories that the upgrade can replace.
  for entry in "${APP_ENTRIES[@]}"; do
    if [[ -e "$PROJECT/$entry" ]]; then cp -a -- "$PROJECT/$entry" "$BACKUP/"; fi
  done
  if [[ -n "$(ls -A "$BACKUP")" ]]; then
    BACKUP_ROOT="${BECOME_BACKUPS:-$HOME/.local/state/become/backups}"
    mkdir -p "$BACKUP_ROOT"
    destination="$BACKUP_ROOT/$(date +%Y%m%d-%H%M%S)-$$"
    mv -- "$BACKUP" "$destination"
    echo "Previous files backed up to $destination"
  else
    rmdir "$BACKUP"
  fi
  for entry in "${APP_ENTRIES[@]}"; do cp -a -- "$SOURCE/$entry" "$PROJECT/"; done
  # Retain an existing project's ignore rules and add the V2 rules.
  touch "$PROJECT/.gitignore"
  for rule in 'node_modules/' '.env*' '!.env.example' '.vercel/' '*.db' '*.sqlite' '*.sqlite3'; do
    grep -Fqx -- "$rule" "$PROJECT/.gitignore" || printf '%s\n' "$rule" >> "$PROJECT/.gitignore"
  done
  echo "BECOME V2 installed in $PROJECT"
fi

[[ -f "$PROJECT/package.json" && -f "$PROJECT/vercel.json" && -f "$PROJECT/api/workspace.js" ]] ||
  die "V2 source is missing. Provide the path to become-v2.zip."

# Save this deployment script inside the project for subsequent deployments.
if [[ "$SCRIPT" != "$(realpath -m "$PROJECT/deploy.sh")" ]]; then
  install -m 700 "$SCRIPT" "$PROJECT/deploy.sh"
fi

if $INSTALL_ONLY; then
  printf 'Install complete. Run: cd "%s" && npm run dev\n' "$PROJECT"
  exit 0
fi

require node
require npm
require npx
[[ "$(node -p 'Number(process.versions.node.split(".")[0])')" -ge 24 ]] ||
  die "Node.js 24 or later is required."

cd "$PROJECT"
echo "Installing dependencies and running tests..."
npm install
npm test
npm run build

# Deploy only an allowlisted staging copy of the V2 application. The original
# backend database, old applications, local .env files and other files are never
# included in the upload.
STAGE="$TEMP/become"
mkdir -p "$STAGE"
for entry in api server public scripts tests package.json vercel.json package-lock.json; do
  if [[ -e "$PROJECT/$entry" ]]; then cp -a -- "$PROJECT/$entry" "$STAGE/"; fi
done
cat > "$STAGE/.vercelignore" <<'EOF'
.env*
**/.env*
*.db
**/*.db
*.sqlite
**/*.sqlite
*.sqlite3
**/*.sqlite3
node_modules/
EOF
if [[ -f "$PROJECT/.vercel/project.json" ]]; then
  mkdir -p "$STAGE/.vercel"
  cp -- "$PROJECT/.vercel/project.json" "$STAGE/.vercel/project.json"
fi
cd "$STAGE"
if ! npx --yes vercel whoami >/dev/null 2>&1; then
  npx --yes vercel login
fi
if [[ ! -f .vercel/project.json ]]; then
  echo "Choose your personal Hobby account and link or create the BECOME project."
  npx --yes vercel link
fi
[[ -f .vercel/project.json ]] || die "Vercel project was not linked."
mkdir -p "$PROJECT/.vercel"
cp -- .vercel/project.json "$PROJECT/.vercel/project.json"

echo "Current production environment variables:"
npx --yes vercel env ls production
read -r -p "Add MONGODB_URI (Atlas connection string) now? [y/N] " add_uri
if [[ "$add_uri" =~ ^[Yy]$ ]]; then
  echo "Enter your Atlas connection URI in Vercel's secret prompt."
  npx --yes vercel env add MONGODB_URI production --sensitive
fi
echo "MONGODB_DB is optional; the application defaults to become."
echo "Check that the Atlas database user and network access are configured."
read -r -p "Deploy to production now (MongoDB configured)? [y/N] " confirm
[[ "$confirm" =~ ^[Yy]$ ]] || { echo "Deployment cancelled. Local installation and project link retained."; exit 0; }

npx --yes vercel --prod
echo "Deployment finished. Open the URL shown above."
