export type Scale = Record<string, number>;
export type FallbackScale = "4.0" | "5.0";
export type Course = {
  id: string; semester: string; code: string; credits: number; grade: string;
};
export type DegreeClassification =
  | { status: "classified"; label: string }
  | { status: "below-threshold" }
  | { status: "unsupported" };

type ClassificationBand = { minimum: number; label: string };

export function fallbackGradeScale(scale: FallbackScale): Scale {
  return scale === "4.0"
    ? { A: 4, B: 3, C: 2, D: 1, F: 0 }
    : { A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 };
}

export function gradeScaleForSchool(name: string, scale: Scale): Scale {
  const schoolName = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!schoolName.includes("unizik") && !schoolName.includes("nnamdiazikiwe")) return scale;

  return { A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 };
}

export function degreeClassificationForSchool(name: string, cgpa: number): DegreeClassification {
  const schoolName = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  let bands: ClassificationBand[];

  if (schoolName.includes("universityofibadan")) {
    bands = [
      { minimum: 3.5, label: "First Class" },
      { minimum: 3, label: "Second Class Upper" },
      { minimum: 2, label: "Second Class Lower" },
      { minimum: 1, label: "Third Class" },
    ];
  } else if (
    (schoolName.includes("unilorin") || schoolName.includes("universityofilorin")) &&
    schoolName.includes("computerengineering")
  ) {
    bands = [
      { minimum: 4.5, label: "First Class" },
      { minimum: 3.5, label: "Second Class Upper" },
      { minimum: 2.4, label: "Second Class Lower" },
      { minimum: 1.5, label: "Third Class" },
      { minimum: 1, label: "Pass" },
    ];
  } else {
    return { status: "unsupported" };
  }

  if (!Number.isFinite(cgpa)) return { status: "unsupported" };
  const band = bands.find(({ minimum }) => cgpa >= minimum);
  return band ? { status: "classified", label: band.label } : { status: "below-threshold" };
}

export function gpa(courses: Course[], scale: Scale): number {
  let points = 0, credits = 0;
  for (const c of courses) {
    const p = scale[c.grade];
    if (p === undefined) continue; // unknown grade: ignore
    points += p * c.credits;
    credits += c.credits;
  }
  return credits ? points / credits : 0;
}

export function bySemester(courses: Course[], scale: Scale) {
  const groups = new Map<string, Course[]>();
  for (const c of courses)
    groups.set(c.semester, [...(groups.get(c.semester) ?? []), c]);
  return [...groups].map(([semester, list]) => ({ semester, gpa: gpa(list, scale) }));
}