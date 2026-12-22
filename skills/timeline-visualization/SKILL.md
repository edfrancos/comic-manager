---
name: timeline-visualization
description: >-
  Design and render parallel chronological swimlanes, convergence bridges,
  dependency highlights, and toggleable linear reading paths for hundreds of
  comic issues without visual clutter.
---

# Timeline Visualization

## Purpose
Make complex parallel Marvel arcs immediately legible on both mobile screens and wide desktop monitors.

## Activation Conditions
- Designing or coding the Level 2 Parallel Swimlanes board, Convergence Bridges, or Linear Order view.

## Required Inputs
- `eras`, `lanes`, `blocks`, `dependencies`, `convergences`, and design tokens.

## Operating Procedure
1. Encode the three lanes (`Origins & Supporting`, `Bendis / Avengers`, `Hickman / Secret Wars`) using both semantic color and distinct shape/label cues so meaning never depends on color alone.
2. On desktop (`>= 1024px`), render true 3-column aligned swimlanes connected by subtle Convergence Bridge markers at shared milestones (*Secret Invasion*, *Dark Reign*, *Siege*, *Marvel NOW!*).
3. On mobile (`< 1024px`), use clean lane filter tabs or stacked sections with explicit convergence banners to guarantee zero horizontal overflow.
4. Support toggling seamlessly to a DAG-derived Recommended Linear Order.

## Required Tools
- CSS Grid/Flexbox, React, semantic SVG connectors (minimal, crisp, high-contrast).

## Constraints
- Avoid glowing borders, purple-on-dark neon aesthetics, or dense spaghetti lines.

## Output Format
Responsive React timeline components and CSS layout rules.

## Acceptance Criteria
- Zero horizontal overflow at `390px` and `1440px`; convergences clearly link participating lanes.
