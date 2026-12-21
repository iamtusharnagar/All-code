# Legal and Data Protection Orientation

Read for Step 1 when analysis rights are unclear, personal data is involved, or EU/US rules apply. This is orientation for planning, not legal advice; confirm commercial deployments with a lawyer.

## Interoperability Reverse Engineering

- **EU:** Article 6 of Directive 2009/24/EC allows a licensed user to decompile a program when indispensable to obtain information needed for interoperability with an independently created program, provided the information is not readily available and work stays confined to the needed parts. Article 8 voids contract clauses that exclude this right. In Germany this is implemented in § 69e UrhG.
- **US:** 17 U.S.C. § 1201(f) permits narrow interoperability exceptions under specific conditions, while license terms and other law still apply. Bypassing DRM, license checks, or technical protection measures remains out of scope for this module.
- Reading customer-owned data through administrator-granted access is the strongest footing. Inspect code only to understand the data layer, never to copy vendor code into the bridge.

Record in `BRIDGE.md`: who holds the license, who authorized the work, which vendor options were checked (confirming no adequate interface), and which parts of the software were inspected.

## Personal Data

- **GDPR:** The customer is typically the controller; whoever operates or maintains the bridge is usually a processor and needs a data processing agreement (Art. 28). Health data is a special category (Art. 9): minimize fields, keep data on site, and encrypt traffic leaving the site.
- **Germany (professional secrecy):** Doctors, lawyers, tax advisers, and related professions fall under § 203 StGB. External service providers with access must be bound to confidentiality in writing (§ 203 (3) and (4) StGB).
- **US health data:** A bridge handling protected health information (PHI) for a covered entity requires a Business Associate Agreement (BAA) under HIPAA.

Record in `DATA-PROTECTION.md`: every personal-data field returned, every destination (local only, named client, cloud service), cache/log retention, where the bridge runs, and active agreements.

## Fixtures, Logs, and Screenshots

Test installations restored from real backups still contain real people's records. Replace names, birth dates, addresses, contact details, IDs, and free text before fixtures, logs, issue reports, screenshots, or prompts leave the test machine.
