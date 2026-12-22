---
name: context-management
description: >-
  Minimize redundant token consumption and context drift by transferring
  structured repository artifacts instead of full conversation histories and
  scoping subagent prompts strictly to relevant files.
---

# Context Management

## Purpose
Keep specialist subagents sharp, accurate, and cost-efficient by supplying only the exact contracts and inputs each task requires.

## Activation Conditions
- Constructing subagent prompts or performing incremental re-audits after targeted fixes.

## Required Inputs
- Artifact paths, schema contracts, and specific defect ticket IDs.

## Operating Procedure
1. Store immutable sources once in `research/sources/`.
2. Reference output paths (`research/catalog/bibliographic-catalog.json`, `schemas/*.schema.json`) rather than pasting giant blobs repeatedly.
3. On correction iterations, pass only the changed files and open ticket IDs to the owning agent and re-verifying auditor.
4. Keep `SKILL.md` files concise and single-purpose.

## Required Tools
- Subagent invocation prompts, artifact links.

## Constraints
- Never force downstream agents to redo completed bibliographic research except for independent audit verification.

## Output Format
Focused, path-referenced subagent task prompts.

## Acceptance Criteria
- Every subagent prompt names exact input files, exact owned output files, and clear completion criteria.
