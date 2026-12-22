---
name: agent-orchestration
description: >-
  Coordinate specialized agents across parallel and sequential execution waves
  using artifact handoff contracts, strict ownership boundaries, and structured
  audit correction loops.
---

# Agent Orchestration

## Purpose
Maximize execution quality and speed by delegating domain tasks to specialist subagents while preserving independent audits.

## Activation Conditions
- Launching Waves 1–6 or routing audit correction requests between agents.

## Required Inputs
- `agents/registry.json`, `agents/contracts.md`, phase plan.

## Operating Procedure
1. Dispatch independent tracks concurrently (e.g., Bibliographic Research, Data Architecture, and UI/UX Design in Wave 1).
2. Gate dependent phases on completed handoff artifacts and passing hooks.
3. Route auditor defects strictly back to the owning agent instead of editing cross-domain files directly.
4. Assign appropriate model tiers (`flash` for normalization/extraction, `pro` for continuity/architecture/audits).

## Required Tools
- `define_subagent`, `invoke_subagent`, `send_message`.

## Constraints
- Never override a justified auditor block unilaterally.

## Output Format
Verified artifacts per wave and clean structured commits per domain prefix.

## Acceptance Criteria
- All 7 specialist subagents execute their assigned scopes cleanly with independent QA and editorial sign-off.
