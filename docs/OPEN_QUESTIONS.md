# Open questions
Last updated: 2026-12-16

## Open
- **Q-002** Where does catalogue data come from at the start? (ITTF rubber list, brand catalogues, manual entry, community data with permission) Researched 2026-12-15 (private notes): no open dataset exists; brand pages and the ITTF list cover the facts. Needs the owner's decision. Blades: official brand sites via the scraper (D-029); rubbers still open.
- **Q-004** Will test-group players actually share their setup links? (the main validation question)
- **Q-006** Will we have enough uncut rubber weight data from legitimate sources? Brands rarely publish it. If not enough: show \"weight unknown\" and estimate where possible.
- **Q-007** Share preview card and overall UI/UX: design several sketches first (Claude design), then decide. Don't rush: UI/UX will decide success. Share page content parked (owner will sketch screens). Inputs so far: the share page should look the same as the result screen after creating a setup; draft content list (title, bat visual, three parts, weight, actions Share/Copy/Favorite/Use as starting point, "Build your own"); builder layout ideas in D-023.
- **Q-009** Confirm the link format (proposal, decide in Phase 2): bytes = version (1) · flags (bit0 nickname, bit1-3 blade/FH/BH custom text) · blade id (varint) · handle · per rubber: id (varint), thickness (mm×10, 0 = max), colour enum · optional length-prefixed UTF-8 nickname/custom text · CRC-16 checksum; base64url. Example: Viscaria(12) / Dignics 09C(40) 2.1 red / Tenergy 05(17) 2.0 black / "Ivan" → `/s/AQEMKBUBERQABEl2YW5zyQ` (without handle byte). Every version decodable forever; invalid CRC or unknown ID → 404; free text re-validated on every render.
- **Q-011** What is a rubber's catalogue ID? The ITTF approval code (e.g. 14-035) links naturally to the ITTF list, but D-010 needs IDs that never change, and some rubbers exist with and without a code. Proposal: our own slug as ID, ITTF code as a separate field.
- **Q-012** Do volunteered measurements (players entering a weight they measured themselves) count as a legitimate source, and from when? Related: R-009.
- **Q-013** Penhold versions with different specs. Butterfly lists Chinese penhold (CS) versions of some blades with a different weight, head size and style text from the shakehand version. D-031 merges them into one record (shakehand values kept, the difference listed in `data/coverage.md`). Should penhold versions with their own specs become separate blades instead?
- **Q-014** Regional brand sites. Butterfly and JOOLA come from their North American sites (D-032). JOOLA there publishes most specs only as prose, so about 90% of its spec fields are empty. Should the scraper use the brands' EU sites instead (needs those hosts allowed and checked for terms), or keep the US sites?
- **Q-015** Weight given only as a bound ("< 80 g" or "> 90 g", 13 DONIC blades). Kept as `null` (D-031). Store it as a one-sided range instead, so a weight estimate can use it?
- **Q-016** STIGA lists CYBERSHAPE and CWT versions as their own products with their own specs; the catalogue keeps them as separate blades. Is that the right grain for the builder, or should they become variants of one blade?

## Resolved
- **Q-010** Share previews vs GitHub Pages. Answer: GitHub Pages until Phase 3, then move hosting to one with server routes (D-026).
- **Q-008** Framework. Answer: Astro + Preact (D-018).
- **Q-001** Product name and domain. Answer: name **tt-setup**; tt-setup.com is available (10.99 EUR/yr, checked 2026-12-15). See D-004.
