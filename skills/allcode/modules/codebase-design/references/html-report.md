# Architecture Review HTML Report Format

Render as one self-contained HTML file in the OS temp directory. Use Tailwind CSS and Mermaid ESM CDNs for clean schematic presentation, mixing Mermaid graphs with hand-built CSS/SVG cross-sections, mass diagrams, and call-graph collapses so cards do not all look identical.

## Scaffold

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Architecture review for {{repo name}}</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script type="module">
      import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";
      mermaid.initialize({ startOnLoad: true, theme: "neutral", securityLevel: "loose" });
    </script>
    <style>
      .seam { stroke-dasharray: 4 4; }
      .leak { stroke: #dc2626; }
      .deep { background: linear-gradient(135deg, #0f172a, #1e293b); }
    </style>
  </head>
  <body class="bg-stone-50 text-slate-900 font-sans">
    <main class="max-w-5xl mx-auto px-6 py-12 space-y-12">
      <header>...</header>
      <section id="candidates" class="space-y-10">...</section>
      <section id="top-recommendation">...</section>
    </main>
  </body>
</html>
```

## Card Structure & Diagram Variety

- **Header:** Repo name, date, and compact legend (solid box = module, dashed line = seam, red edge = leakage, dark box = deep module).
- **Each candidate `<article>`:**
  - Short title naming the deepening, strength badge (`Strong` emerald, `Worth exploring` amber, `Speculative` slate), dependency tag (`in-process`, `local-substitutable`, `ports & adapters`, `mock`), and monospaced file list.
  - **Before / After side-by-side diagram (~320px tall):** Pick the right visual per candidate:
    - *Mermaid graph/sequence:* dependency tangles or multi-hop round trips collapsing into one seam.
    - *Hand-built boxes & SVG arrows:* showing a thick dark deep module absorbing faded internal helpers.
    - *Layer cross-section:* 5–6 thin pass-through horizontal bands collapsing into one consolidated band.
    - *Mass diagram:* tall-interface/thin-implementation rectangles flipping to short-interface/deep-implementation.
  - **Problem** (1 sentence), **Solution** (1 sentence), **Wins** (<=6-word bullets in glossary & `codebase-design` terms, e.g., `"Tests hit one interface"`, `"Locality: pricing stops leaking"`), and optional amber ADR callout.
- **Top recommendation section:** One highlighted card naming which candidate to tackle first and why, linked by anchor.
- **No app JS or bloated prose:** If a diagram needs a paragraph to understand, redraw the diagram. Stick strictly to `codebase-design` terms (`module`, `interface`, `implementation`, `depth`, `seam`, `adapter`, `leverage`, `locality`).
