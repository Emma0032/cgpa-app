export type Scale = Record<string, number>;
export type Course = {
  id: string; semester: string; code: string; credits: number; grade: string;
};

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