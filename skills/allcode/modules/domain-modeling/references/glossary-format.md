# GLOSSARY.md Format

## Structure

```markdown
# {Context Name}

{One or two sentence description of what this context is and why it exists.}

## Language

**Order**:
{One or two sentence definition of what the concept IS.}
_Avoid_: Purchase, transaction

**Invoice**:
A request for payment for an **Order**, sent to its **Customer** after delivery.
_Avoid_: Bill, payment request

**Customer**:
A person or organization that places an **Order**.
_Avoid_: Client, buyer, account
```

## Rules

- **Be opinionated.** Pick one canonical term per concept and put synonyms under `_Avoid_`.
- **Keep definitions tight.** One or two sentences maximum. Define what it IS, not implementation behavior.
- **Bold cross-references.** When a definition mentions another glossary term, bold it (`**Order**`) and let the surrounding phrasing state the relationship.
- **Project-specific concepts only.** Exclude general programming terms (timeouts, errors, helpers). Include only concepts specific to this domain context.
- **Group under subheadings** only when natural clusters emerge; otherwise keep a flat list.

## Multi-Context Repos (`GLOSSARY-MAP.md`)

When a repo spans multiple bounded contexts, place `GLOSSARY-MAP.md` at the root:

```markdown
# Glossary Map

## Contexts

- [Ordering](./src/ordering/GLOSSARY.md): receives and tracks customer orders
- [Billing](./src/billing/GLOSSARY.md): generates invoices and processes payments

## Relationships

- **Ordering -> Fulfillment**: Ordering emits `OrderPlaced` events; Fulfillment consumes them
- **Ordering <-> Billing**: Shared types for `CustomerId` and `Money`
```

Infer layout automatically: if `GLOSSARY-MAP.md` exists, route by context (asking only if ambiguous); if only root `GLOSSARY.md` exists, use single-context mode; if neither exists, create `GLOSSARY.md` lazily on the first resolved term.
