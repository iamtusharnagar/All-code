---
name: setup-wizard
description: Use when generating an interactive bash wizard to guide a human through manual steps they must perform, such as third-party dashboards, credentials, .env files, CI secrets, or one-off cutovers
license: MIT
---

# Interactive Human Setup Wizards

> Adapted for Allcode from [`mattpocock/skills`](https://github.com/mattpocock/skills) (`wizard`, [MIT](../../../../licenses/mattpocock-skills-MIT.txt)).

Generate an interactive bash script for manual procedures **only a human can complete** (creating external accounts/API keys, walking third-party dashboards, populating `.env` and CI secrets, or one-off cutovers). Never use a wizard for commands an agent can run directly.

Default to ephemeral scripts in a scratch or `scripts/` location, deleted after setup; commit only when the user wants a repeatable onboarding script documented in the repo.

## Process

1. **Scope the procedure first (read the repo cold):** Inspect `.env*`, `README*`, `docker-compose*`, app config, and `.github/workflows/*` (`secrets.*` / `vars.*`) — or current vs target migration state — before asking questions. Present the ordered stages and each captured value (where it comes from, where it lands: `.env`, CI secret, both, or action-only, and whether it is secret) for confirmation.
2. **Map each stage's exact steps:** State the exact URL and UI navigation path (`Dashboard -> Developers -> API keys -> Reveal key`). Never invent unverified dashboard menus — verify docs or ask the user when unsure.
3. **Author from [scripts/wizard-template.sh](scripts/wizard-template.sh):** Copy the template to the target path. Keep the shared library above the `STAGES` marker intact (it handles `tput` color fallback, WSL/macOS/Linux/Windows URL opening, hidden `ask_secret`, `0600` idempotent `.env` upserts, `gh secret`/`gh variable` writes, and summaries). Replace only `run_wizard`'s stages and set `TOTAL_STAGES` accurately:
   - Open URL before prompting for its value.
   - Use `ask_secret` for sensitive values and `ask` for public ones.
   - Call `write_env` for persisted local config and `set_secret` / `set_var` only for values CI uses.
   - Gate irreversible cutover steps with `confirm`.
   - Keep each `stage` focused on one screen (each stage clears the screen).
4. **Verify statically & hand off:** Run `bash -n <script>` (and `shellcheck <script>` if available) and `chmod +x <script>`. Never run the interactive wizard end-to-end yourself (it opens browsers and blocks on stdin); verify statically that every scoped variable is captured and CI secret names match workflow references. Tell the user how to run it (and link it in `README.md` if committed).
