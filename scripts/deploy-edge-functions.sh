#!/usr/bin/env bash
set -euo pipefail

# Deploy all Supabase Edge Functions found under infra/supabase/functions/* (preferred)
# Fallback to supabase/functions/* if infra path not found (backward compatibility)
# Usage:
#   bash scripts/deploy-edge-functions.sh -p <project_ref>
# or
#   SUPABASE_PROJECT_REF=<project_ref> bash scripts/deploy-edge-functions.sh

PROJECT_REF="${SUPABASE_PROJECT_REF:-}"

while [[ $# -gt 0 ]]; do
  case "$1" in
    -p|--project-ref)
      PROJECT_REF="$2"; shift 2;;
    -h|--help)
      echo "Usage: $0 -p <project_ref>"; exit 0;;
    *)
      echo "Unknown arg: $1"; exit 1;;
  esac
done

if [[ -z "$PROJECT_REF" ]]; then
  echo "ERROR: project ref is required. Provide with -p or SUPABASE_PROJECT_REF env var." >&2
  exit 1
fi

if ! command -v supabase >/dev/null 2>&1; then
  echo "ERROR: supabase CLI not found. Install from https://supabase.com/docs/reference/cli/installation" >&2
  exit 1
fi

ROOT_DIR=$(cd "$(dirname "$0")/.." && pwd)
PREFERRED_FUNCS_DIR="$ROOT_DIR/infra/supabase/functions"
LEGACY_FUNCS_DIR="$ROOT_DIR/supabase/functions"

if [[ -d "$PREFERRED_FUNCS_DIR" ]]; then
  FUNCS_DIR="$PREFERRED_FUNCS_DIR"
  BASE_DIR="$ROOT_DIR/infra"
  echo "Using functions directory: $FUNCS_DIR (base: $BASE_DIR)"
elif [[ -d "$LEGACY_FUNCS_DIR" ]]; then
  FUNCS_DIR="$LEGACY_FUNCS_DIR"
  BASE_DIR="$ROOT_DIR"
  echo "Using legacy functions directory: $FUNCS_DIR (base: $BASE_DIR)"
else
  echo "ERROR: functions directory not found. Checked: $PREFERRED_FUNCS_DIR and $LEGACY_FUNCS_DIR" >&2
  exit 1
fi

echo "Deploying Edge Functions to project: $PROJECT_REF"

FAILED=()
DEPLOYED=()

pushd "$BASE_DIR" >/dev/null
for path in "$FUNCS_DIR"/*; do
  [[ -d "$path" ]] || continue
  name=$(basename "$path")
  # Consider a function valid if it has an index.ts or index.js
  if [[ ! -f "$path/index.ts" && ! -f "$path/index.js" ]]; then
    echo "Skipping $name (no index.ts/js)"
    continue
  fi
  echo "→ Deploying $name ..."
  if supabase functions deploy "$name" --project-ref "$PROJECT_REF"; then
    DEPLOYED+=("$name")
  else
    echo "× Failed: $name" >&2
    FAILED+=("$name")
  fi
done
popd >/dev/null

echo
echo "Deployment summary"
echo "-------------------"
if [[ ${#DEPLOYED[@]} -gt 0 ]]; then
  echo "Deployed: ${DEPLOYED[*]}"
else
  echo "Deployed: none"
fi
if [[ ${#FAILED[@]} -gt 0 ]]; then
  echo "Failed:   ${FAILED[*]}" >&2
  exit 2
fi

echo "All done."
