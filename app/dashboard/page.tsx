"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { supabase } from "@/lib/supabase";
import {
  bySemester,
  degreeClassificationForSchool,
  fallbackGradeScale,
  gpa,
  gradeScaleForSchool,
  type FallbackScale,
  type Course,
  type Scale,
} from "@/lib/cgpa";

type School = { id: string; name: string; grades: Scale };
type Profile = {
  user_id: string;
  school_id: string | null;
  institution_name: string | null;
  grading_scale: Scale | null;
  academic_calendar: "semesters" | "trimesters" | null;
  program: string | null;
  current_level: string | null;
  current_term: string | null;
  graduation_credits: number | string | null;
};
type ProfileDraft = {
  schoolId: string;
  customInstitution: boolean;
  institutionName: string;
  fallbackScale: FallbackScale;
  academicCalendar: "semesters" | "trimesters";
  program: string;
  currentLevel: string;
  currentTerm: string;
  graduationCredits: string;
};
type CourseFormRow = { id: string; code: string; credits: string; grade: string };
type CourseFormState = { year: string; term: string; rows: CourseFormRow[] };
type Notice = { message: string; tone: "success" | "error" };
type IconName =
  | "book"
  | "chevron"
  | "download"
  | "file"
  | "filter"
  | "plus"
  | "search"
  | "settings"
  | "spark"
  | "trash"
  | "upload"
  | "x";

const normalizeKey = (value: unknown) =>
  String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");

const courseKey = (semester: string, code: string) =>
  `${normalizeKey(semester)}::${normalizeKey(code)}`;

const createCourseFormRow = (id: string): CourseFormRow => ({
  id,
  code: "",
  credits: "",
  grade: "",
});

const termsForCalendar = (calendar: ProfileDraft["academicCalendar"]) =>
  calendar === "trimesters"
    ? ["Trimester 1", "Trimester 2", "Trimester 3"]
    : ["Semester 1", "Semester 2"];

function academicRecordLoadError(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "object" &&
          error !== null &&
          "message" in error &&
          typeof error.message === "string"
        ? error.message
        : typeof error === "string"
          ? error
          : "Could not load your academic record.";
  const normalizedMessage = message.toLowerCase();
  const missingAcademicProfileField = [
    "institution_name",
    "grading_scale",
    "academic_calendar",
    "program",
    "current_level",
    "current_term",
    "graduation_credits",
  ].some((field) => normalizedMessage.includes(field)) &&
    (normalizedMessage.includes("column") ||
      normalizedMessage.includes("schema cache") ||
      normalizedMessage.includes("does not exist"));

  return missingAcademicProfileField
    ? "Your database is missing the academic profile fields. Run supabase/academic-profile-fields.sql in the Supabase SQL Editor, then try again."
    : message;
}

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
        <path d="M4 5.5v16M8 7h8m-8 4h8" />
      </>
    ),
    chevron: <path d="m7 10 5 5 5-5" />,
    download: (
      <>
        <path d="M12 3v12m-5-5 5 5 5-5" />
        <path d="M5 17v4h14v-4" />
      </>
    ),
    file: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6M8 13h8m-8 4h8" />
      </>
    ),
    filter: (
      <>
        <path d="M4 7h16M7 12h10m-7 5h4" />
        <circle cx="8" cy="7" r="1.5" />
        <circle cx="15" cy="12" r="1.5" />
      </>
    ),
    plus: <path d="M12 5v14m-7-7h14" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    settings: (
      <>
        <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
        <path d="m19.4 15 .1.1a1.8 1.8 0 1 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3 .9v.2a1.8 1.8 0 1 1-3.6 0v-.2a1.8 1.8 0 0 0-3-.9l-.1.1a1.8 1.8 0 1 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-.9-3H3.7a1.8 1.8 0 1 1 0-3.6h.2a1.8 1.8 0 0 0 .9-3l-.1-.1a1.8 1.8 0 1 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3-.9v-.2a1.8 1.8 0 1 1 3.6 0v.2a1.8 1.8 0 0 0 3 .9l.1-.1a1.8 1.8 0 1 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 .9 3h.2a1.8 1.8 0 1 1 0 3.6h-.2a1.8 1.8 0 0 0-.9 3Z" />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
        <path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z" />
      </>
    ),
    trash: (
      <>
        <path d="M4 7h16m-10 4v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V4m-5 5 5-5 5 5" />
        <path d="M5 15v5h14v-5" />
      </>
    ),
    x: <path d="m18 6-12 12M6 6l12 12" />,
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function GradeChart({
  semesters,
  maxGrade,
  termLabel,
}: {
  semesters: ReturnType<typeof bySemester>;
  maxGrade: number;
  termLabel: string;
}) {
  const entries = semesters.slice(-6);
  const points = entries.map((entry, index) => {
    const x = entries.length === 1 ? 160 : 24 + (index * 272) / (entries.length - 1);
    const y = 103 - (entry.gpa / maxGrade) * 78;
    return { ...entry, x, y };
  });
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = points.length
    ? `M ${points[0].x},108 L ${points.map((point) => `${point.x},${point.y}`).join(" L ")} L ${points.at(-1)?.x},108 Z`
    : "";

  return (
    <div className="chart-wrap">
      {points.length ? (
        <>
          <svg
            className="grade-chart"
            viewBox="0 0 320 132"
            role="img"
            aria-label={`Grade point average by ${termLabel}`}
          >
            <defs>
              <linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#92dfc5" stopOpacity=".3" />
                <stop offset="100%" stopColor="#92dfc5" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[25, 64, 103].map((y) => (
              <line key={y} x1="12" x2="308" y1={y} y2={y} className="chart-gridline" />
            ))}
            <path d={area} fill="url(#chart-fill)" />
            {points.length > 1 && <polyline points={line} className="chart-line" />}
            {points.map((point) => (
              <g key={point.semester}>
                <circle cx={point.x} cy={point.y} r="4" className="chart-dot" />
                <title>{`${point.semester}: ${point.gpa.toFixed(2)}`}</title>
              </g>
            ))}
          </svg>
          <div className="chart-labels">
            {points.map((point) => (
              <span key={point.semester} title={point.semester}>
                {point.semester}
              </span>
            ))}
          </div>
        </>
      ) : (
        <div className="chart-empty">
          <span className="chart-empty-icon"><Icon name="spark" size={20} /></span>
          <p>Your {termLabel}-by-{termLabel} story will show up here.</p>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [schools, setSchools] = useState<School[]>([]);
  const [school, setSchool] = useState<School | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clearingResults, setClearingResults] = useState(false);
  const [q, setQ] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("all");
  const [courseForm, setCourseForm] = useState<CourseFormState>({
    year: "",
    term: "",
    rows: [createCourseFormRow("course-row-0")],
  });
  const nextCourseRowId = useRef(1);
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [schoolSearch, setSchoolSearch] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState<ProfileDraft>({
    schoolId: "",
    customInstitution: false,
    institutionName: "",
    fallbackScale: "5.0",
    academicCalendar: "semesters",
    program: "",
    currentLevel: "",
    currentTerm: "",
    graduationCredits: "",
  });
  const [goal, setGoal] = useState(3.5);
  const [pageError, setPageError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);

  const notify = useCallback((message: string, tone: Notice["tone"] = "success") => {
    setNotice({ message, tone });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setPageError("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError?.name === "AuthSessionMissingError") {
        router.replace("/login");
        return;
      }
      if (authError) throw authError;
      if (!user) {
        router.replace("/login");
        return;
      }

      const [schoolsResult, profileResult, coursesResult] = await Promise.all([
        supabase.from("schools").select("*").order("name"),
        supabase
          .from("profiles")
          .select("user_id, school_id, institution_name, grading_scale, academic_calendar, program, current_level, current_term, graduation_credits")
          .maybeSingle(),
        supabase.from("courses").select("*").order("created_at"),
      ]);
      if (schoolsResult.error) throw schoolsResult.error;
      if (profileResult.error) throw profileResult.error;
      if (coursesResult.error) throw coursesResult.error;

      const all = ((schoolsResult.data ?? []) as School[]).map((item) => ({
        ...item,
        grades: gradeScaleForSchool(item.name, item.grades),
      }));
      const savedProfile = profileResult.data as Profile | null;
      setSchools(all);
      setProfile(savedProfile);
      const savedSchool = all.find((item) => item.id === savedProfile?.school_id);
      const customScale = savedProfile?.grading_scale;
      setSchool(
        savedSchool ??
          (customScale && savedProfile?.institution_name
            ? {
                id: savedProfile.user_id,
                name: savedProfile.institution_name,
                grades: customScale,
              }
            : null),
      );
      setProfileDraft({
        schoolId: savedProfile?.school_id ?? "",
        customInstitution: !savedProfile?.school_id && Boolean(savedProfile?.institution_name),
        institutionName: savedProfile?.institution_name ?? "",
        fallbackScale:
          savedProfile?.grading_scale &&
          Object.values(savedProfile.grading_scale).some((value) => value > 4)
            ? "5.0"
            : "4.0",
        academicCalendar: savedProfile?.academic_calendar ?? "semesters",
        program: savedProfile?.program ?? "",
        currentLevel: savedProfile?.current_level ?? "",
        currentTerm: savedProfile?.current_term ?? "",
        graduationCredits:
          savedProfile?.graduation_credits == null
            ? ""
            : String(savedProfile.graduation_credits),
      });
      setCourses((coursesResult.data ?? []) as Course[]);
    } catch (error) {
      setPageError(academicRecordLoadError(error));
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!showCourseForm) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowCourseForm(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showCourseForm]);

  useEffect(() => {
    if (!school) return;
    const timer = window.setTimeout(() => {
      const stored = window.localStorage.getItem(`stride-goal-${school.id}`);
      const max = Math.max(...Object.values(school.grades), 0);
      const storedGoal = stored === null ? Number.NaN : Number(stored);
      setGoal(Number.isFinite(storedGoal) && storedGoal > 0 ? Math.min(storedGoal, max) : Math.min(3.5, max));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [school]);

  const semesters = useMemo(
    () => (school ? bySemester(courses, school.grades) : []),
    [courses, school],
  );
  const maxGrade = school ? Math.max(...Object.values(school.grades), 0) : 0;
  const currentGpa = school ? gpa(courses, school.grades) : 0;
  const degreeClassification = school
    ? degreeClassificationForSchool(school.name, currentGpa)
    : { status: "unsupported" as const };
  const earnedCredits = school
    ? courses.reduce(
        (total, course) =>
          total + (school.grades[course.grade] > 0 ? Number(course.credits || 0) : 0),
        0,
      )
    : 0;
  const graduationCredits = Number(profile?.graduation_credits ?? 0);
  const degreeProgress =
    graduationCredits > 0 ? Math.min((earnedCredits / graduationCredits) * 100, 100) : 0;
  const profileComplete = Boolean(
    profile &&
      school &&
      (profile.institution_name || school.name) &&
      profile.academic_calendar &&
      profile.program?.trim() &&
      profile.current_level?.trim() &&
      profile.current_term,
  );
  const academicTermLabel =
    profile?.academic_calendar === "trimesters" ? "trimester" : "semester";
  const courseSemesters = [...new Set(courses.map((course) => course.semester))];
  const filteredCourses = courses
    .slice()
    .reverse()
    .filter((course) => {
      const matchesSearch = `${course.code} ${course.semester} ${course.grade}`
        .toLowerCase()
        .includes(q.trim().toLowerCase());
      return matchesSearch && (semesterFilter === "all" || course.semester === semesterFilter);
    });

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        router.replace("/login");
        return;
      }
      const selectedSchool = profileDraft.customInstitution
        ? null
        : schools.find((item) => item.id === profileDraft.schoolId);
      if (!profileDraft.customInstitution && !selectedSchool) {
        throw new Error("Choose an institution or select the unlisted-institution option.");
      }

      const institutionName = profileDraft.customInstitution
        ? profileDraft.institutionName.trim()
        : selectedSchool?.name ?? "";
      const program = profileDraft.program.trim();
      const currentLevel = profileDraft.currentLevel.trim();
      if (!institutionName || !program || !currentLevel || !profileDraft.currentTerm) {
        throw new Error("Complete the institution, program, current level, and academic term fields.");
      }
      const grades = selectedSchool
        ? selectedSchool.grades
        : fallbackGradeScale(profileDraft.fallbackScale);
      const graduationCreditsValue = profileDraft.graduationCredits.trim()
        ? Number(profileDraft.graduationCredits)
        : null;
      if (
        graduationCreditsValue !== null &&
        (!Number.isFinite(graduationCreditsValue) || graduationCreditsValue <= 0)
      ) {
        throw new Error("Graduation credits must be a number greater than zero.");
      }

      const updatedProfile: Profile = {
        user_id: user.id,
        school_id: selectedSchool?.id ?? null,
        institution_name: institutionName,
        grading_scale: selectedSchool ? null : grades,
        academic_calendar: profileDraft.academicCalendar,
        program,
        current_level: currentLevel,
        current_term: profileDraft.currentTerm,
        graduation_credits: graduationCreditsValue,
      };
      const { error } = await supabase.from("profiles").upsert(updatedProfile);
      if (error) throw error;
      setProfile(updatedProfile);
      setSchool(
        selectedSchool ?? {
          id: user.id,
          name: institutionName,
          grades,
        },
      );
      setEditingProfile(false);
      notify("Your academic profile has been saved.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save your academic profile.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function addCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!school || clearingResults) return;
    const year = courseForm.year.trim();
    const term = courseForm.term;
    if (!year || !term) {
      notify("Enter a year or level and choose an academic term.", "error");
      return;
    }
    const semester = `${year} — ${term}`;
    const rows: Array<{ semester: string; code: string; credits: number; grade: string }> = [];
    for (const [index, row] of courseForm.rows.entries()) {
      const grade = Object.keys(school.grades).find(
        (item) => item.toLowerCase() === row.grade.trim().toLowerCase(),
      );
      const credits = Number(row.credits);
      if (!row.code.trim()) {
        notify(`Enter a course code for course ${index + 1}.`, "error");
        return;
      }
      if (!grade) {
        notify(
          `Choose a valid grade for course ${index + 1}: ${Object.keys(school.grades).join(", ")}.`,
          "error",
        );
        return;
      }
      if (!Number.isFinite(credits) || credits <= 0) {
        notify(`Credit units for course ${index + 1} must be greater than zero.`, "error");
        return;
      }
      rows.push({
        semester,
        code: row.code.trim().toUpperCase(),
        credits,
        grade,
      });
    }

    const duplicateCodes = rows
      .map((course) => normalizeKey(course.code))
      .filter((code, index, codes) => codes.indexOf(code) !== index);
    if (duplicateCodes.length) {
      notify("Each course code can only appear once in this submission.", "error");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from("courses").insert(rows);
      if (error) throw error;
      setCourseForm({
        year: "",
        term: "",
        rows: [createCourseFormRow(`course-row-${nextCourseRowId.current++}`)],
      });
      setShowCourseForm(false);
      await load();
      notify(`${rows.length} ${rows.length === 1 ? "course was" : "courses were"} added to your record.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not add these courses.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function uploadResults(file: File) {
    if (!school || clearingResults) return;

    try {
      setUploading(true);
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!firstSheet) throw new Error("The uploaded file does not contain a sheet.");

      const rows = XLSX.utils.sheet_to_json<unknown[]>(firstSheet, {
        header: 1,
        defval: "",
        raw: false,
      });
      const imported: Array<{ semester: string; code: string; credits: number; grade: string }> = [];
      const invalidGrades: string[] = [];
      let level = "";
      let term = "";
      let headers: { semester: number; code: number; credits: number; grade: number } | null = null;
      const aliases = {
        semester: ["semester", "term", "session", "yearsemester"],
        code: ["coursecode", "course", "code", "subject", "module"],
        credits: ["credits", "creditunits", "creditunit", "units", "unit"],
        grade: ["grade", "finalgrade", "result", "mark"],
      };

      for (const [index, row] of rows.entries()) {
        const values = row.map((value) => String(value ?? "").trim());
        const firstCell = values[0] ?? "";
        const normalizedFirstCell = normalizeKey(firstCell);

        if (/^\d+(?:st|nd|rd|th)?\s*level$/i.test(firstCell)) {
          level = firstCell;
          term = "";
          continue;
        }

        if (["firstsemester", "secondsemester", "semester1", "semester2", "1stsemester", "2ndsemester"].includes(normalizedFirstCell)) {
          term = firstCell;
          continue;
        }

        const headerIndices = Object.fromEntries(
          Object.entries(aliases).map(([field, names]) => [
            field,
            values.findIndex((value) => names.includes(normalizeKey(value))),
          ]),
        ) as Record<keyof typeof aliases, number>;

        if (headerIndices.code >= 0 && headerIndices.credits >= 0 && headerIndices.grade >= 0) {
          headers = {
            semester: headerIndices.semester,
            code: headerIndices.code,
            credits: headerIndices.credits,
            grade: headerIndices.grade,
          };
          continue;
        }

        if (!headers) continue;

        const code = values[headers.code] ?? "";
        const credits = values[headers.credits] ?? "";
        const grade = values[headers.grade] ?? "";
        if (!code || !credits || !grade) continue;

        const numericCredits = Number(credits);
        const normalizedGrade = grade.toUpperCase();
        if (!Number.isFinite(numericCredits) || numericCredits <= 0) {
          throw new Error(`Invalid credit units on spreadsheet row ${index + 1}.`);
        }
        if (!(normalizedGrade in school.grades)) {
          invalidGrades.push(`row ${index + 1}: ${grade}`);
          continue;
        }

        const semesterInRow = headers.semester >= 0 ? values[headers.semester] : "";
        const semester = semesterInRow || [level, term].filter(Boolean).join(" - ");
        if (!semester) continue;

        imported.push({
          semester,
          code: code.toUpperCase(),
          credits: numericCredits,
          grade: normalizedGrade,
        });
      }

      if (invalidGrades.length) {
        throw new Error(
          `These grades are not in your school's grade scale (${Object.keys(school.grades).join(", ")}): ${invalidGrades.join("; ")}`,
        );
      }

      if (!imported.length) {
        throw new Error(
          "No completed course results were found. Include Course Code, Credit Units, and Grade columns under each level and semester heading, or use a flat table with a Semester column.",
        );
      }

      const existingKeys = new Set(
        courses.map((course) => courseKey(course.semester, course.code)),
      );
      const importedKeys = new Set<string>();
      const newCourses = imported.filter((course) => {
        const key = courseKey(course.semester, course.code);
        if (existingKeys.has(key) || importedKeys.has(key)) return false;
        importedKeys.add(key);
        return true;
      });
      const skippedDuplicates = imported.length - newCourses.length;

      if (!newCourses.length) {
        await load();
        notify(`All ${imported.length} results already exist in your record. Nothing was added.`);
        return;
      }

      const { error } = await supabase.from("courses").insert(newCourses);
      if (error) throw error;

      await load();
      const duplicateMessage = skippedDuplicates
        ? ` Skipped ${skippedDuplicates} duplicate ${skippedDuplicates === 1 ? "result" : "results"}.`
        : "";
      notify(`Imported ${newCourses.length} new ${newCourses.length === 1 ? "course result" : "course results"}.${duplicateMessage} Incomplete rows were skipped.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not import spreadsheet data.", "error");
    } finally {
      setUploading(false);
    }
  }

  async function removeCourse(course: Course) {
    if (clearingResults) return;
    if (!window.confirm(`Remove ${course.code} from ${course.semester}?`)) return;
    try {
      const { error } = await supabase.from("courses").delete().eq("id", course.id);
      if (error) throw error;
      setCourses((items) => items.filter((item) => item.id !== course.id));
      notify(`${course.code} was removed from your record.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not remove this course.", "error");
    }
  }

  async function clearAllResults() {
    if (!courses.length || clearingResults || uploading || saving) return;
    const confirmed = window.confirm(
      `Permanently delete all ${courses.length} course results? Your account and institution will stay, but this cannot be undone.`,
    );
    if (!confirmed) return;

    setClearingResults(true);
    try {
      const courseIds = courses.map((course) => course.id);
      const { data, error } = await supabase
        .from("courses")
        .delete()
        .in("id", courseIds)
        .select("id");
      if (error) throw error;

      const removedIds = new Set((data ?? []).map((course) => course.id));
      if (removedIds.size !== courseIds.length) {
        await load();
        throw new Error(`Only ${removedIds.size} of ${courseIds.length} course results could be deleted. Refresh and try again.`);
      }

      setCourses([]);
      setQ("");
      setSemesterFilter("all");
      notify("All course results have been cleared. Your account and institution are unchanged.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not clear your course results.", "error");
    } finally {
      setClearingResults(false);
    }
  }

  function exportResults() {
    if (!courses.length) {
      notify("Add a course before exporting your academic record.", "error");
      return;
    }
    const worksheet = XLSX.utils.json_to_sheet(
      courses.map(({ semester, code, credits, grade }) => ({ Semester: semester, "Course code": code, Credits: credits, Grade: grade })),
    );
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Course results");
    XLSX.writeFile(workbook, "stride-course-results.xlsx");
    notify("Your course record has been exported.");
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      notify(error.message, "error");
      return;
    }
    router.replace("/");
  }

  if (loading) {
    return (
      <main className="screen-state">
        <span className="brand-mark"><Icon name="spark" size={21} /></span>
        <p>Getting your study space ready…</p>
      </main>
    );
  }

  if (pageError) {
    return (
      <main className="screen-state">
        <span className="brand-mark error-mark"><Icon name="file" size={21} /></span>
        <h1>We couldn’t load your record</h1>
        <p>{pageError}</p>
        <button className="button button-primary" onClick={() => void load()}>Try again</button>
      </main>
    );
  }

  if (!school || !profileComplete || editingProfile) {
    const matchingSchools = schools.filter((item) =>
      item.name.toLowerCase().includes(schoolSearch.toLowerCase()),
    );
    return (
      <main className="onboarding-screen">
        <header className="onboarding-brand">
          <span className="brand-mark"><Icon name="spark" size={21} /></span>
          <span>stride</span>
        </header>
        <section className="onboarding-card">
          <div className="onboarding-orbit"><Icon name="book" size={28} /></div>
          <p className="eyebrow">A little context first</p>
          <h1>Set up your study profile</h1>
          <p className="muted-copy">Tell us about your institution and current program so your progress is organized around your academic calendar.</p>
          <form className="onboarding-form" onSubmit={(event) => void saveProfile(event)}>
            <label className="form-field">
              <span>Find your institution</span>
              <span className="search-field institution-search">
                <Icon name="search" size={18} />
                <input
                  aria-label="Search institutions"
                  placeholder="Search institutions"
                  value={schoolSearch}
                  onChange={(event) => setSchoolSearch(event.target.value)}
                />
              </span>
            </label>
            {!profileDraft.customInstitution && (
              <div className="school-options" aria-label="Institution choices">
                {matchingSchools.slice(0, 30).map((item) => (
                  <button
                    className={`school-option${profileDraft.schoolId === item.id ? " school-option-selected" : ""}`}
                    key={item.id}
                    type="button"
                    disabled={saving}
                    aria-pressed={profileDraft.schoolId === item.id}
                    onClick={() =>
                      setProfileDraft((draft) => ({
                        ...draft,
                        schoolId: item.id,
                        institutionName: item.name,
                      }))
                    }
                  >
                    <span className="school-monogram">{item.name.slice(0, 1).toUpperCase()}</span>
                    <span>{item.name}</span>
                    {profileDraft.schoolId === item.id && <span className="school-arrow">Selected</span>}
                  </button>
                ))}
                {!matchingSchools.length && (
                  <p className="no-schools">
                    {schools.length ? "No institutions match that search." : "No listed institutions are available."}
                  </p>
                )}
              </div>
            )}
            <button
              className="text-button profile-fallback-toggle"
              type="button"
              disabled={saving}
              onClick={() =>
                setProfileDraft((draft) => ({
                  ...draft,
                  customInstitution: !draft.customInstitution,
                  schoolId: "",
                }))
              }
            >
              {profileDraft.customInstitution ? "Choose a listed institution instead" : "My institution isn’t listed"}
            </button>
            {profileDraft.customInstitution && (
              <div className="profile-fields-grid">
                <label className="form-field form-full">
                  <span>Institution name</span>
                  <input
                    required
                    maxLength={160}
                    placeholder="Enter your institution"
                    value={profileDraft.institutionName}
                    onChange={(event) =>
                      setProfileDraft({ ...profileDraft, institutionName: event.target.value })
                    }
                  />
                </label>
                <label className="form-field form-full">
                  <span>Fallback grading scale</span>
                  <select
                    value={profileDraft.fallbackScale}
                    onChange={(event) =>
                      setProfileDraft({
                        ...profileDraft,
                        fallbackScale: event.target.value as FallbackScale,
                      })
                    }
                  >
                    <option value="5.0">Standard 5.0 scale (A–F)</option>
                    <option value="4.0">Standard 4.0 scale (A–F)</option>
                  </select>
                </label>
              </div>
            )}
            {!profileDraft.customInstitution && schools.some((item) => item.id === profileDraft.schoolId) && (
              <p className="selected-institution">
                Using {schools.find((item) => item.id === profileDraft.schoolId)?.name}
              </p>
            )}
            <div className="profile-fields-grid">
              <label className="form-field">
                <span>Academic calendar</span>
                <select
                  required
                  value={profileDraft.academicCalendar}
                  onChange={(event) => {
                    const academicCalendar = event.target.value as ProfileDraft["academicCalendar"];
                    setProfileDraft({
                      ...profileDraft,
                      academicCalendar,
                      currentTerm: termsForCalendar(academicCalendar)[0],
                    });
                  }}
                >
                  <option value="semesters">Semesters</option>
                  <option value="trimesters">Trimesters</option>
                </select>
              </label>
              <label className="form-field">
                <span>Current semester / trimester</span>
                <select
                  required
                  value={profileDraft.currentTerm}
                  onChange={(event) =>
                    setProfileDraft({ ...profileDraft, currentTerm: event.target.value })
                  }
                >
                  <option value="" disabled>Select term</option>
                  {profileDraft.currentTerm &&
                    !termsForCalendar(profileDraft.academicCalendar).includes(profileDraft.currentTerm) && (
                      <option value={profileDraft.currentTerm}>{profileDraft.currentTerm}</option>
                    )}
                  {termsForCalendar(profileDraft.academicCalendar).map((term) => (
                    <option key={term} value={term}>{term}</option>
                  ))}
                </select>
              </label>
              <label className="form-field form-full">
                <span>Program or major</span>
                <input
                  required
                  maxLength={160}
                  placeholder="e.g. Computer Science, B.Sc."
                  value={profileDraft.program}
                  onChange={(event) => setProfileDraft({ ...profileDraft, program: event.target.value })}
                />
              </label>
              <label className="form-field form-full">
                <span>Current year / level</span>
                <input
                  required
                  maxLength={80}
                  placeholder="e.g. Year 2 / 200 Level"
                  value={profileDraft.currentLevel}
                  onChange={(event) =>
                    setProfileDraft({ ...profileDraft, currentLevel: event.target.value })
                  }
                />
              </label>
              <label className="form-field form-full">
                <span>Total graduation credits <small>(optional)</small></span>
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  placeholder="e.g. 120"
                  value={profileDraft.graduationCredits}
                  onChange={(event) =>
                    setProfileDraft({ ...profileDraft, graduationCredits: event.target.value })
                  }
                />
              </label>
            </div>
            <div className="profile-form-actions">
              {profileComplete && (
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
              )}
              <button className="button button-primary" type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save study profile"}
              </button>
            </div>
          </form>
          <button className="text-button onboarding-signout" onClick={() => void signOut()}>Sign out</button>
        </section>
      </main>
    );
  }

  const gradeGoal = Math.min(Math.max(goal, 0), maxGrade || goal);
  const goalProgress = gradeGoal > 0 ? Math.min((currentGpa / gradeGoal) * 100, 100) : 0;

  return (
    <div className="app-shell" id="overview">
      <aside className="sidebar">
        <a className="brand" href="#overview" aria-label="Stride home">
          <span className="brand-mark"><Icon name="spark" size={21} /></span>
          <span>stride</span>
        </a>

        <div className="sidebar-label">Workspace</div>
        <nav className="side-nav" aria-label="Main navigation">
          <a className="nav-item active" href="#overview"><span className="nav-icon"><Icon name="spark" /></span>Overview</a>
          <a className="nav-item" href="#courses"><span className="nav-icon"><Icon name="book" /></span>My courses<span className="nav-count">{courses.length}</span></a>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-label">Your institution</div>
          <button className="institution-card" onClick={() => setEditingProfile(true)}>
            <span className="school-monogram">{school.name.slice(0, 1).toUpperCase()}</span>
            <span className="institution-name">{school.name}<small>{profile?.program ?? "Academic profile"}</small></span>
            <Icon name="chevron" size={16} />
          </button>
          <button className="nav-item account-button" onClick={() => void signOut()}>
            <span className="nav-icon"><Icon name="settings" /></span>Sign out
          </button>
          <div className="sidebar-footer"><span className="online-dot" />Your progress is up to date</div>
        </div>
      </aside>

      <main className="main-content">
        <header className="mobile-header">
          <a className="brand" href="#overview">
            <span className="brand-mark"><Icon name="spark" size={19} /></span>
            <span>stride</span>
          </a>
          <div className="mobile-header-actions">
            <button className="mobile-profile" onClick={() => setEditingProfile(true)}>Profile</button>
            <button className="mobile-signout" onClick={() => void signOut()}>Sign out</button>
          </div>
        </header>
        <div className="page-container">
          <div className="topline">
            <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-divider">/</span><strong>Overview</strong></div>
            <div className="topline-right"><span className="online-dot" /> All changes saved</div>
          </div>

          <section className="page-heading">
            <div>
              <p className="eyebrow">YOUR ACADEMIC JOURNEY</p>
              <h1>Your academic journey, in focus.</h1>
              <p className="heading-subtitle">
                {[profile?.program, profile?.current_level, profile?.current_term, school.name].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="heading-actions">
              <button className="button button-secondary" onClick={() => fileInput.current?.click()} disabled={uploading || clearingResults || saving}>
                <Icon name="upload" size={17} />{uploading ? "Importing…" : "Import results"}
              </button>
              <input
                ref={fileInput}
                className="visually-hidden"
                type="file"
                accept=".xlsx,.xls,.csv"
                disabled={uploading || clearingResults || saving}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadResults(file);
                  event.target.value = "";
                }}
              />
              <button className="button button-primary" onClick={() => setShowCourseForm(true)} disabled={clearingResults}>
                <Icon name="plus" size={18} /> Add a course
              </button>
            </div>
          </section>

          <section className="hero-card" aria-label="Cumulative grade point average">
            <div className="hero-copy">
              <div className="hero-kicker"><span className="hero-live-dot" /> YOUR CUMULATIVE GPA</div>
              <div className="hero-score-row">
                <span className="hero-score">{currentGpa.toFixed(2)}</span>
                <span className="hero-score-out">/ {maxGrade.toFixed(1)}</span>
              </div>
              <p className="hero-caption">
                {courses.length
                  ? `Based on ${courses.length} ${courses.length === 1 ? "course" : "courses"} across ${semesters.length} ${semesters.length === 1 ? academicTermLabel : `${academicTermLabel}s`}.`
                  : "Add your first course to see your academic progress take shape."}
              </p>
              <div className="hero-scale">
                <span className="scale-dot" /> {school.name}
              </div>
            </div>
            <div className="hero-graphic" aria-hidden="true">
              <div className="hero-ring hero-ring-outer" />
              <div className="hero-ring hero-ring-middle" />
              <div className="hero-ring hero-ring-inner" />
              <div className="hero-orbit-dot orbit-dot-one" />
              <div className="hero-orbit-dot orbit-dot-two" />
              <div className="hero-graphic-core"><Icon name="spark" size={25} /></div>
              <div className="hero-graphic-label">KEEP<br />GOING</div>
            </div>
            <div className="hero-decoration hero-decoration-one" />
            <div className="hero-decoration hero-decoration-two" />
          </section>

          <section className="metrics-grid" aria-label="Academic summary">
            <article className="metric-card">
              <span className="metric-icon metric-icon-lilac"><Icon name="book" size={19} /></span>
              <span className="metric-label">Courses completed</span>
              <strong className="metric-value">{courses.length}</strong>
              <span className="metric-footnote">Across your full record</span>
            </article>
            <article className="metric-card">
              <span className="metric-icon metric-icon-mint"><Icon name="spark" size={19} /></span>
              <span className="metric-label">Credits earned</span>
              <strong className="metric-value">{earnedCredits.toLocaleString()}</strong>
              <span className="metric-footnote">Credit units completed</span>
            </article>
            <article className="metric-card">
              <span className="metric-icon metric-icon-peach"><Icon name="file" size={19} /></span>
              <span className="metric-label">Terms tracked</span>
              <strong className="metric-value">{semesters.length}</strong>
              <span className="metric-footnote">Your learning timeline</span>
            </article>
            <article className="metric-card">
              <span className="metric-icon metric-icon-lilac"><Icon name="spark" size={19} /></span>
              <span className="metric-label">Degree class estimate</span>
              <strong className="metric-value metric-classification-value">
                {!courses.length
                  ? "—"
                  : degreeClassification.status === "classified"
                    ? degreeClassification.label
                    : degreeClassification.status === "below-threshold"
                      ? "Below pass threshold"
                      : "Not available"}
              </strong>
              <span className="metric-footnote">
                {degreeClassification.status === "unsupported"
                  ? "No verified bands for this institution"
                  : "Current GPA only; not an awarded degree"}
              </span>
            </article>
          </section>

          {graduationCredits > 0 && (
            <section className="degree-progress panel" aria-label="Degree credit progress">
              <div className="degree-progress-heading">
                <div>
                  <p className="eyebrow">YOUR DEGREE</p>
                  <h2>Credit progress</h2>
                </div>
                <strong>
                  {earnedCredits.toLocaleString()} <span>/ {graduationCredits.toLocaleString()} credits</span>
                </strong>
              </div>
              <div
                className="degree-progress-track"
                role="progressbar"
                aria-label="Degree credits completed"
                aria-valuemin={0}
                aria-valuemax={graduationCredits}
                aria-valuenow={Math.min(earnedCredits, graduationCredits)}
              >
                <span style={{ width: `${degreeProgress}%` }} />
              </div>
              <p>{Math.round(degreeProgress)}% of your graduation-credit target</p>
            </section>
          )}

          <section className="insights-grid">
            <article className="panel trend-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">THE BIG PICTURE</p>
                  <h2>Your GPA over time</h2>
                </div>
                <span className="panel-meta">Last {Math.min(semesters.length, 6)} {academicTermLabel}s</span>
              </div>
              <GradeChart semesters={semesters} maxGrade={maxGrade || 4} termLabel={academicTermLabel} />
            </article>

            <article className="panel goal-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">A NORTH STAR</p>
                  <h2>Your GPA goal</h2>
                </div>
                <span className="goal-spark"><Icon name="spark" size={18} /></span>
              </div>
              <div className="goal-score-row">
                <span className="goal-current">{currentGpa.toFixed(2)}</span>
                <span className="goal-divider">/</span>
                <label className="goal-input-wrap">
                  <span className="visually-hidden">Target GPA</span>
                  <input
                    type="number"
                    aria-label="Target GPA"
                    min="0.1"
                    max={maxGrade}
                    step="0.1"
                    value={goal}
                    onChange={(event) => setGoal(Number(event.target.value))}
                    onBlur={() => {
                      const nextGoal = Math.max(0.1, Math.min(Number(goal) || 0.1, maxGrade));
                      setGoal(nextGoal);
                      window.localStorage.setItem(`stride-goal-${school.id}`, String(nextGoal));
                    }}
                  />
                </label>
              </div>
              <div
                className="goal-progress"
                role="progressbar"
                aria-label="Progress toward your GPA goal"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(goalProgress)}
              >
                <span style={{ width: `${goalProgress}%` }} />
              </div>
              <div className="goal-foot">
                <span>{Math.round(goalProgress)}% of your target</span>
                <span>{currentGpa >= gradeGoal && courses.length ? "Goal reached ✨" : "You’ve got this"}</span>
              </div>
              <p className="goal-note">Your target is saved on this device. Adjust it anytime.</p>
            </article>
          </section>

          <section className="panel courses-panel" id="courses">
            <div className="panel-heading courses-heading">
              <div>
                <p className="eyebrow">THE DETAILS</p>
                <h2>Your courses <span className="heading-count">{courses.length}</span></h2>
              </div>
              <div className="course-heading-actions">
                <button
                  className="text-button clear-results-button"
                  onClick={() => void clearAllResults()}
                  disabled={!courses.length || clearingResults || uploading || saving}
                >
                  <Icon name="trash" size={15} />{clearingResults ? "Clearing…" : "Clear all"}
                </button>
                <button className="text-button export-button" onClick={exportResults} disabled={!courses.length || clearingResults}>
                  <Icon name="download" size={16} /> Export
                </button>
              </div>
            </div>

            <div className="course-toolbar">
              <label className="search-field course-search">
                <Icon name="search" size={17} />
                <input
                  aria-label="Search courses"
                  placeholder="Search course or semester"
                  value={q}
                  onChange={(event) => setQ(event.target.value)}
                />
                {q && <button className="clear-search" onClick={() => setQ("")} aria-label="Clear search"><Icon name="x" size={15} /></button>}
              </label>
              <label className="filter-field">
                <Icon name="filter" size={16} />
                <select aria-label="Filter by academic term" value={semesterFilter} onChange={(event) => setSemesterFilter(event.target.value)}>
                  <option value="all">All terms</option>
                  {courseSemesters.map((semester) => <option key={semester} value={semester}>{semester}</option>)}
                </select>
                <Icon name="chevron" size={15} />
              </label>
            </div>

            {filteredCourses.length ? (
              <div className="course-table-wrap">
                <table className="course-table">
                  <thead>
                    <tr><th>COURSE</th><th>ACADEMIC TERM</th><th>CREDITS</th><th>GRADE</th><th><span className="visually-hidden">Actions</span></th></tr>
                  </thead>
                  <tbody>
                    {filteredCourses.map((course) => {
                      const gradeValue = school.grades[course.grade];
                      const gradeTone = gradeValue >= maxGrade * 0.75 ? "grade-strong" : gradeValue >= maxGrade * 0.5 ? "grade-steady" : "grade-soft";
                      return (
                        <tr key={course.id}>
                          <td><span className="course-avatar">{course.code.slice(0, 1)}</span><strong>{course.code}</strong></td>
                          <td><span className="semester-tag">{course.semester}</span></td>
                          <td>{course.credits}<span className="credit-unit"> cr</span></td>
                          <td><span className={`grade-pill ${gradeTone}`}>{course.grade}</span></td>
                          <td className="course-actions">
                            <button className="icon-button delete-course" onClick={() => void removeCourse(course)} aria-label={`Remove ${course.code}`} disabled={clearingResults}>
                              <Icon name="trash" size={16} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="course-empty">
                <span className="empty-icon"><Icon name={courses.length ? "search" : "book"} size={22} /></span>
                <h3>{courses.length ? "No courses found" : "Your course list is ready"}</h3>
                <p>{courses.length ? "Try a different search or semester filter." : "Add a course or import your results to get started."}</p>
                {!courses.length && <button className="button button-secondary" onClick={() => setShowCourseForm(true)}><Icon name="plus" size={16} /> Add your first course</button>}
              </div>
            )}
            {courses.length > 0 && (
              <div className="table-footer">
                <span>Showing {filteredCourses.length} of {courses.length} courses</span>
                <button className="text-button" onClick={() => { setQ(""); setSemesterFilter("all"); }}>Clear filters</button>
              </div>
            )}
          </section>

          <footer className="page-footer"><span>Made for the long game.</span><span>Small steps add up.</span></footer>
        </div>
      </main>

      {showCourseForm && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowCourseForm(false); }}>
          <section className="course-modal" role="dialog" aria-modal="true" aria-labelledby="course-modal-title">
            <div className="modal-heading">
              <span className="modal-icon"><Icon name="book" size={20} /></span>
              <button className="icon-button modal-close" onClick={() => setShowCourseForm(false)} aria-label="Close dialog"><Icon name="x" /></button>
              <p className="eyebrow">ADD TO YOUR RECORD</p>
              <h2 id="course-modal-title">Add courses at once.</h2>
              <p className="muted-copy">Choose the year and term once, then add every course from that period.</p>
            </div>
            <form className="course-form" onSubmit={(event) => void addCourse(event)}>
              <label className="form-field">
                <span>Year / level</span>
                <input
                  required
                  maxLength={80}
                  placeholder="e.g. Year 2 / 200 Level"
                  value={courseForm.year}
                  onChange={(event) => setCourseForm({ ...courseForm, year: event.target.value })}
                />
              </label>
              <label className="form-field">
                <span>{academicTermLabel === "trimester" ? "Trimester" : "Semester"}</span>
                <select
                  required
                  value={courseForm.term}
                  onChange={(event) => setCourseForm({ ...courseForm, term: event.target.value })}
                >
                  <option value="" disabled>Select term</option>
                  {termsForCalendar(profile?.academic_calendar ?? "semesters").map((term) => (
                    <option key={term} value={term}>{term}</option>
                  ))}
                </select>
              </label>
              <div className="course-entry-list form-full">
                {courseForm.rows.map((row, index) => (
                  <div className="course-entry-row" key={row.id}>
                    <label className="form-field">
                      <span>Course code</span>
                      <input
                        required
                        maxLength={32}
                        placeholder="e.g. BIO 101"
                        value={row.code}
                        onChange={(event) =>
                          setCourseForm({
                            ...courseForm,
                            rows: courseForm.rows.map((item) =>
                              item.id === row.id ? { ...item, code: event.target.value } : item,
                            ),
                          })
                        }
                      />
                    </label>
                    <label className="form-field">
                      <span>Credits</span>
                      <input
                        required
                        type="number"
                        min="0.1"
                        step="0.1"
                        placeholder="3"
                        value={row.credits}
                        onChange={(event) =>
                          setCourseForm({
                            ...courseForm,
                            rows: courseForm.rows.map((item) =>
                              item.id === row.id ? { ...item, credits: event.target.value } : item,
                            ),
                          })
                        }
                      />
                    </label>
                    <label className="form-field">
                      <span>Final grade</span>
                      <select
                        required
                        value={row.grade}
                        onChange={(event) =>
                          setCourseForm({
                            ...courseForm,
                            rows: courseForm.rows.map((item) =>
                              item.id === row.id ? { ...item, grade: event.target.value } : item,
                            ),
                          })
                        }
                      >
                        <option value="" disabled>Select grade</option>
                        {Object.entries(school.grades).sort((a, b) => b[1] - a[1]).map(([grade, value]) => (
                          <option key={grade} value={grade}>{grade} · {value.toFixed(1)} pts</option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="icon-button remove-course-row"
                      type="button"
                      aria-label={`Remove course ${index + 1}`}
                      disabled={courseForm.rows.length === 1}
                      onClick={() =>
                        setCourseForm({
                          ...courseForm,
                          rows: courseForm.rows.filter((item) => item.id !== row.id),
                        })
                      }
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                ))}
              </div>
              <button
                className="text-button add-course-row"
                type="button"
                onClick={() =>
                  setCourseForm({
                    ...courseForm,
                    rows: [
                      ...courseForm.rows,
                      createCourseFormRow(`course-row-${nextCourseRowId.current++}`),
                    ],
                  })
                }
              >
                <Icon name="plus" size={16} /> Add another course
              </button>
              <div className="modal-actions">
                <button className="button button-secondary" type="button" onClick={() => setShowCourseForm(false)}>Cancel</button>
                <button className="button button-primary" type="submit" disabled={saving || clearingResults}>
                  {saving ? "Saving…" : `Save ${courseForm.rows.length} ${courseForm.rows.length === 1 ? "course" : "courses"}`}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {notice && (
        <div className={`toast toast-${notice.tone}`} role={notice.tone === "error" ? "alert" : "status"}>
          <span className="toast-indicator" />
          <span>{notice.message}</span>
          <button className="toast-close" onClick={() => setNotice(null)} aria-label="Dismiss notification"><Icon name="x" size={16} /></button>
        </div>
      )}
    </div>
  );
}
