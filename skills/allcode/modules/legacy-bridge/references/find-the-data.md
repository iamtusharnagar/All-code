# Find the Data

Read for Steps 2 and 3. Start from the installation directory on the copy and follow every reference outward.

## Order of Work

1. **Inventory the installation directory.** Identify the runtime (.NET, native binary, Electron/Node, Java), bundled database engines, service names, and config files. Use your connected inspection tools when available (checking their actual advertised schemas) or standard read-only file listings.
2. **Read configuration files.** Inspect `*.config`, `*.ini`, `*.xml`, `*.json`, and `*.udl` files for connection strings, data paths, and import/export folders. On Windows, check vendor keys under `HKLM\SOFTWARE` and `HKLM\SOFTWARE\WOW6432Node`.
3. **Inspect data-access code** (authorized copy only):
   - **.NET (`*.exe` / `*.dll` with CLI metadata):** use a managed-assembly analyzer to locate ORM mappings, `SqlCommand` strings, table names, and connection-string builders.
   - **Native (Delphi, C++, VB6):** open in a native disassembler/decompiler and search strings for `SELECT`, `INSERT INTO`, `UPDATE`, table names, and file extensions.
   - **Electron or Node:** inspect the extracted JS tree or ASAR for IPC handlers, SQL queries, and file paths.
   - **HTTP client-server app:** record traffic in a test-environment browser or proxy capture (HAR/SAZ/mitmproxy) and inspect the saved capture without replaying credentials or live URLs.
4. **Read the schema from the engine** (table below) and match it against the names found in code.

## Engines and Disk Artifacts

| Engine | Files and signs | Read-only access | Watch the app write |
| --- | --- | --- | --- |
| Microsoft SQL Server (often Express) | service `MSSQLSERVER` or `MSSQL$<instance>`, `sqlservr.exe`, `*.mdf` / `*.ldf` | login with only `db_datareader`, or restore a `.bak` copy | Extended Events session filtered to the app database |
| Firebird / InterBase | `*.fdb`, `*.gdb`, `firebird.conf` | user with `SELECT` grants; copy via `gbak` | Firebird trace API (`fbtracemgr`) |
| SAP SQL Anywhere (Sybase) | `*.db` + `*.log`, `dbsrv*.exe` or `dbeng*.exe` | user with read grants on a copy | engine request logging |
| Actian Zen / Pervasive (Btrieve) | `*.btr`, `*.dat`, `*.mkd`, dictionary `FILE.DDF`, `FIELD.DDF`, `INDEX.DDF` | ODBC through the DDF dictionary on a copy | diff data files before and after one action |
| Microsoft Access | `*.mdb`, `*.accdb`, lock files `*.ldb` / `*.laccdb` | open a copy read-only | diff a copy before and after one action |
| dBase, FoxPro, Clipper | `*.dbf`, indexes `*.ndx` / `*.cdx` / `*.ntx`, memos `*.dbt` / `*.fpt` | read a copy with a DBF reader | diff a copy before and after one action |
| SQLite | `*.db`, `*.sqlite`, `*.sqlite3`, with `-wal` / `-shm` | read-only SQLite inspector on a snapshot | compare two snapshots |
| PostgreSQL, MySQL, MariaDB (bundled) | `pg_hba.conf`, `postgresql.conf`, `my.ini` | role with `SELECT` only | statement logging on the test installation |
| InterSystems Caché / IRIS | `CACHE.DAT`, `IRIS.DAT` | vendor SQL projection, if licensed | ask the vendor; globals are hard to diff |
| Oracle | `tnsnames.ora`, `sqlnet.ora` | user with `SELECT` grants | unified auditing on the test installation |

### Single-Action Diffing

On the test copy, take a snapshot, run **one** action in the app (for example create one appointment), take a second snapshot, and compare row counts and changed rows per table. One action per diff keeps the evidence clean and avoids mixing unrelated background writes.

## Existing Interfaces to Check First

Check these before reading a database directly. They are often documented, vendor-supported, and safer for writes:

- Import/export folders found in config (watch folders, scheduled exports, print-to-file).
- German medical practice software: the xDT family maintained by QMS e.V. (GDT for devices, BDT for practice data transfer, LDT for lab data).
- Healthcare in general: HL7 v2 and FHIR.
- German accounting: DATEV import format.
- QuickBooks Desktop: QuickBooks SDK (qbXML).

## Credentials Boundary

Use a database account created and controlled by the customer's administrator. If the only working credential is embedded or encrypted inside the application binary or config, stop and ask the administrator or vendor for a dedicated account. Note that an embedded credential marker exists without extracting, reusing, or printing its value.
