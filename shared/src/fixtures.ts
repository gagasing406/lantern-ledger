import { newUuid } from "./domain.js";
import type { Item, Ledger } from "./domain.js";

export const HOUSEHOLD_FIXTURES: Ledger = {
  defaultZone: "America/Los_Angeles",
  items: [
    {
      id: newUuid(),
      title: "Clean gutters",
      detail: "Remove leaves from front and back gutters before rain.",
      dueAt: new Date(Date.now() + 7 * 864e5).toISOString(),
      zone: "America/Los_Angeles",
      tags: ["exterior", "seasonal"],
      evidence: [{ id: newUuid(), label: "Before photo", url: "https://example.com/gutters-before.jpg" }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: newUuid(),
      title: "Replace HVAC filter",
      detail: "Use MERV 11 filter; note size on old filter.",
      dueAt: new Date(Date.now() + 14 * 864e5).toISOString(),
      zone: "America/Los_Angeles",
      tags: ["indoor", "maintenance"],
      evidence: [{ id: newUuid(), label: "Filter receipt" }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
};

export const RELEASE_FIXTURES: Ledger = {
  defaultZone: "UTC",
  items: [
    {
      id: newUuid(),
      title: "Write README",
      detail: "Include install, usage, testing and license sections.",
      dueAt: new Date(Date.now() + 3 * 864e5).toISOString(),
      zone: "UTC",
      tags: ["docs"],
      evidence: [{ id: newUuid(), label: "Draft PR", url: "https://github.com/example/repo/pull/1" }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: newUuid(),
      title: "Add MIT license",
      detail: "Place LICENSE file in repo root.",
      dueAt: new Date(Date.now() + 4 * 864e5).toISOString(),
      zone: "UTC",
      tags: ["legal"],
      evidence: [{ id: newUuid(), label: "License file" }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: newUuid(),
      title: "Run test suite",
      detail: "All tests must pass before tagging release.",
      dueAt: new Date(Date.now() + 2 * 864e5).toISOString(),
      zone: "UTC",
      tags: ["qa"],
      evidence: [{ id: newUuid(), label: "CI run", url: "https://github.com/example/repo/actions" }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
};
