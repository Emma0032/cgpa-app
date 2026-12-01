import assert from "node:assert/strict";
import test from "node:test";
import { degreeClassificationForSchool } from "./cgpa.ts";

test("classifies University of Ibadan 2016/17+ CGPAs at official boundaries", () => {
  const school = "University of Ibadan (2016/17+ cohort)";
  const cases = [
    [3.5, "First Class"],
    [3.49, "Second Class Upper"],
    [3, "Second Class Upper"],
    [2.99, "Second Class Lower"],
    [2, "Second Class Lower"],
    [1.99, "Third Class"],
    [1, "Third Class"],
  ];

  for (const [cgpa, label] of cases) {
    assert.deepEqual(degreeClassificationForSchool(school, cgpa), { status: "classified", label });
  }
  assert.deepEqual(degreeClassificationForSchool(school, 0.99), { status: "below-threshold" });
});

test("classifies Ilorin Computer Engineering CGPAs at official boundaries", () => {
  const school = "University of Ilorin (B.Eng. Computer Engineering)";
  const cases = [
    [4.5, "First Class"],
    [3.5, "Second Class Upper"],
    [2.4, "Second Class Lower"],
    [1.5, "Third Class"],
    [1, "Pass"],
  ];

  for (const [cgpa, label] of cases) {
    assert.deepEqual(degreeClassificationForSchool(school, cgpa), { status: "classified", label });
  }
  assert.deepEqual(degreeClassificationForSchool(school, 0.99), { status: "below-threshold" });
});

test("does not apply unverified bands or schemes for other cohorts", () => {
  assert.deepEqual(
    degreeClassificationForSchool("University of Ibadan", 3.8),
    { status: "unsupported" },
  );
  assert.deepEqual(
    degreeClassificationForSchool("Nnamdi Azikiwe University", 4.6),
    { status: "unsupported" },
  );
});
