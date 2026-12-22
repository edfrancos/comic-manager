---
name: schema-design
description: >-
  Author JSON Schema Draft 2020-12 contracts for the public chronology dataset,
  internal bibliographic catalog, and versioned user progress backups. Use
  when establishing or evolving structured data formats.
---

# Schema Design

## Purpose
Provide machine-verifiable contracts ensuring structural validity across dataset authoring, runtime import/export, and automated CI/hook validation.

## Activation Conditions
- Creating or updating `schemas/*.schema.json`.

## Required Inputs
- Domain entity definitions and backward-compatibility requirements.

## Operating Procedure
1. Write strict Draft 2020-12 JSON Schemas with `additionalProperties: false` on public objects to prevent accidental leakage of internal fields or spoiler notes.
2. Specify ID regex patterns (`^[a-z0-9]+(?:-[a-z0-9]+)*$`), enums for classifications/dependency types/roles, and required field lists.
3. Validate schemas using `ajv` (`Ajv2020`) + `ajv-formats`.

## Required Tools
- `ajv`, `ajv-formats`, Node validator scripts.

## Constraints
- Keep `schemas/catalog.schema.json` (internal) strictly separate from `schemas/chronology.schema.json` (public).

## Output Format
Valid JSON Schema files under `schemas/`.

## Acceptance Criteria
- All schemas compile cleanly with Ajv 2020-12 and reject malformed fixtures.
