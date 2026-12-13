# Issue Trackers for Wayfinding, Specs & Tickets

Use whichever tracker the repository already configures (`docs/agents/issue-tracker.md` if present, GitHub if `gh` is configured and pointed at the user's repo, GitLab if `glab` is used, or **Local Markdown** by default with zero setup).

## 1. Local Markdown (Zero-Setup Default)

- **Feature specs & tickets:** `.scratch/<feature-slug>/spec.md` and one file per ticket at `.scratch/<feature-slug>/issues/<NN>-<slug>.md` (`Status: ready-for-agent`, `Blocked by: 01, 02`, `## Comments`).
- **Wayfinding map:** `.scratch/<effort>/map.md` and `.scratch/<effort>/issues/NN-<slug>.md` (`Type: research|prototype|grilling|task`, `Status: open|claimed|resolved`, `Blocked by: NN`, appending `## Answer` on resolution).
- **Frontier:** Open, unclaimed files whose listed `Blocked by` files are all `resolved`.

## 2. GitHub (`gh` CLI)

Before the first `gh issue create` in any repo, verify `gh repo view --json nameWithOwner` points to the user's target repository (not an upstream parent fork).

- **Sub-issues:** `gh issue create --parent <parent> ...` or `gh issue edit <parent> --add-sub-issue <child>` (`gh` >= 2.94; fallback `gh api --method POST repos/<owner>/<repo>/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>` or `Part of #<parent>` at top of body).
- **Blocking edges:** `gh issue create --blocked-by <n1>,<n2> ...` or `gh issue edit <child> --add-blocked-by <blocker>` (`gh` >= 2.94; fallback `dependencies/blocked_by` API with numeric database ID `.id`, or `Blocked by: #<n>` in body).
- **Open blocker count:** `gh api repos/<owner>/<repo>/issues/<n> --jq .issue_dependencies_summary.blocked_by` (0 = unblocked), or filter `[.blockedBy.nodes[] | select(.state == "OPEN")] | length`.
- **Wayfinding frontier:** List open sub-issues of `<map>` with `assignees | length == 0` and `blocked_by == 0`.
- **Claim / Resolve:** `gh issue edit <n> --add-assignee @me`, then `gh issue comment <n>` + `gh issue close <n>`.
- **Note on external PRs vs issues:** GitHub shares IDs between issues and PRs; resolve a bare `#42` via `gh pr view 42` falling back to `gh issue view 42`.

## 3. GitLab (`glab`) & Custom Trackers

- **GitLab:** Use `glab issue create/view/list/note/close` and `glab mr` equivalents, keeping dependencies in issue links or `Blocked by: #<iid>` lines when native links are unavailable.
- **Linear / Jira / Notion / Custom:** Use available MCP/CLI tools to create parent/child items and native blocking relations, or ask once how the team tracks issues if multiple tools exist.
