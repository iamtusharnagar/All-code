# Cross-Links & Redirect Integrity

## Cross-Link Rules (Enforced in CI)

- **Learn & Guides -> Reference:** Link *every* inline-code mention of a public export (not just the first) to its Reference entry.
- **Guides -> Learn:** Link relied-on concepts to their homes in Learn.
- **Reference -> Learn:** Link every entry to at least one Learn heading.

## Links & Redirects Checks

1. **Link check:** Fail CI if any internal link target or `#heading-anchor` is missing.
2. **Committed URL manifest:** Maintain a generated list of every published page path and heading anchor so diffs expose URL changes in PR review.
3. **Permanent redirects & aliases:** Any removed or moved page requires a server redirect; any moved heading anchor requires an anchor alias on its target heading (servers never see URL fragments); deleted exports redirect to their nearest parent page.
4. **Agent/Markdown exports (`llms.txt` & `.md` routes):** When publishing `llms.txt` / `llms-full.txt` or per-page `.md` endpoints (linking `<link rel="alternate" type="text/markdown">` on HTML pages), verify in CI that exported `.md` starts cleanly with the page `#` heading and strips HTML navigation/footer chrome.
