#!/usr/bin/env bash
# Human-in-the-loop bug reproduction loop.
# Copy this template, customize the steps below, and run it so a human drives
# manual UI/login steps while structured KEY=VALUE observations feed back.

set -euo pipefail

step() {
  printf '\n>>> %s\n' "$1"
  read -r -p "    [Enter when done] " _
}

capture() {
  local var="$1" question="$2" answer=""
  printf '\n>>> %s\n' "$question"
  read -r -p "    > " answer
  printf -v "$var" '%s' "$answer"
}

# --- customize below ------------------------------------------------------

step "Open the app at http://localhost:3000 and sign in."
capture ERRORED "Click the target action. Did it fail? (y/n)"
capture ERROR_MSG "Paste the error message (or 'none'):"

# --- customize above ------------------------------------------------------

printf '\n--- Captured ---\n'
printf 'ERRORED=%s\n' "$ERRORED"
printf 'ERROR_MSG=%s\n' "$ERROR_MSG"
