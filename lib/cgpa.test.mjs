import assert from "node:assert/strict";
import test from "node:test";
import { degreeClassificationForSchool, fallbackGradeScale } from "./cgpa.ts";

test("provides standard four- and five-point fallback grading scales", () => {
  assert.deepEqual(fallbackGradeScale("4.0"), { A: 4, B: 3, C: 2, D: 1, F: 0 });
  assert.deepEqual(fallbackGradeScale("5.0"), { A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 });
});

test("classifies University of Ibadan CGPAs at official boundaries", () => {
  const school = "University of Ibadan";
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

test("does not apply department-specific classifications to the whole University of Ilorin", () => {
  const school = "University of Ilorin";
  const cases = [
    5,
    4.5,
    3.5,
    2.4,
    1.5,
    1,
  ];

  for (const cgpa of cases) {
    assert.deepEqual(degreeClassificationForSchool(school, cgpa), { status: "unsupported" });
  }
});

test("does not apply unverified bands to other universities", () => {
  assert.deepEqual(
    degreeClassificationForSchool("University of Lagos", 3.8),
    { status: "unsupported" },
  );
  assert.deepEqual(
    degreeClassificationForSchool("Nnamdi Azikiwe University", 4.6),
    { status: "unsupported" },
  );
});
