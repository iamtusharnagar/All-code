# Static MCP Dependency Review (Zero Execution)

Adapted from `affaan-m/ECC` (`mcp-dependency-review`) under the MIT License.

Audit Model Context Protocol server declarations purely by inspecting configuration files (`.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json`, project plugin manifests, lockfiles). **Never start, spawn, probe, or invoke declared MCP servers during audit.**

## Pinning Classification Matrix

| Specifier Form | Classification | Action |
|---|---|---|
| Exact immutable digest or version (`@modelcontextprotocol/server-github@0.6.2`, `ghcr.io/org/img@sha256:...`) | **Pinned** | Verify checksum/lockfile matches policy |
| Caret/tilde range (`^1.2.3`, `~1.2.3`), branch ref (`@main`), or floating tag (`:latest`, `@latest`) | **Drift Risk (Warning/Block)** | Require exact version or digest pin |
| Bare unpinned runner (`npx -y pkg`, `uvx pkg`, `pipx run pkg`) with no version pin | **High Supply-Chain Risk (Block)** | Pin explicit package version and source hash |
| Local relative binary/script (`./scripts/...`, uninspected local build artifact) | **Local Verification Required** | Audit target script via source inspection + owner approval |

## Environment & Credential Checks

- Flag inline plaintext API keys or tokens inside `env` blocks in version-controlled `.mcp.json` files (must reference env indirection such as `${TOKEN_NAME}` or OS secret store).
- Flag overly broad filesystem roots (`/` or user home) or network/shell MCP servers enabled globally when a narrow project path suffices.
- Check whether third-party remote MCP URLs use HTTPS and belong to approved trusted hosts.
