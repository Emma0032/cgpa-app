export type Scale = Record<string, number>;
export type Course = {
  id: string; semester: string; code: string; credits: number; grade: string;
};

export function gradeScaleForSchool(name: string, scale: Scale): Scale {
  const schoolName = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!schoolName.includes("unizik") && !schoolName.includes("nnamdiazikiwe")) return scale;

  return { A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 };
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