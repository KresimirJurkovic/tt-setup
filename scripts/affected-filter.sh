#!/usr/bin/env bash
# Prints the pnpm selector for the packages a change can affect (D-027).
#   ./scripts/affected-filter.sh <base-ref>   e.g. origin/main
# Output:
#   "-r"                     -> run everything (shared config changed, or no base given)
#   "--filter=...[<base>]"   -> only changed packages plus everything that depends on them
set -euo pipefail
base="${1:-}"
if [[ -z "$base" ]]; then echo "-r"; exit 0; fi

changed="$(git diff --name-only "$base"...HEAD)"
# Files every package depends on: when one changes, nothing can be skipped safely.
shared='^(package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|tsconfig\.base\.json|\.nvmrc|\.github/|scripts/)'
if grep -Eq "$shared" <<<"$changed"; then echo "-r"; else echo "--filter=...[$base]"; fi
