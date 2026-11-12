"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { supabase } from "@/lib/supabase";
import { gpa, bySemester, type Course, type Scale } from "@/lib/cgpa";

type School = { id: string; name: string; grades: Scale };

const normalizeKey = (value: unknown) =>
  String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");

export default function Home() {
  const router = useRouter();
  const [schools, setSchools] = useState<School[]>([]);
  const [school, setSchool] = useState<School | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [q, setQ] = useState("");
  const [form, setForm] = useState({ semester: "", code: "", credits: "", grade: "" });

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.replace("/login");

    const { data: all } = await supabase.from("schools").select("*").order("name");
    setSchools(all ?? []);

    const { data: profile } = await supabase.from("profiles").select("school_id").maybeSingle();
    setSchool(all?.find((s) => s.id === profile?.school_id) ?? null);

    const { data: c } = await supabase.from("courses").select("*").order("created_at");
    setCourses(c ?? []);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    const handle = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(handle);
  }, [load]);

  async function chooseSchool(id: string) {
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("profiles").upsert({ user_id: user!.id, school_id: id });
    load();
  }

  async function addCourse(e: React.FormEvent) {
    e.preventDefault();
    const grade = form.grade.toUpperCase();
    if (!(grade in school!.grades))
      return alert(`Grade must be one of: ${Object.keys(school!.grades).join(", ")}`);
    await supabase.from("courses").insert({
      semester: form.semester, code: form.code.toUpperCase(),
      credits: Number(form.credits), grade,
    });
    setForm({ ...form, code: "", credits: "", grade: "" });
    load();
  }

  async function uploadResults(file: File) {
    if (!school) return;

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

      const { error } = await supabase.from("courses").insert(imported);
      if (error) throw error;

      setForm({ ...form, code: "", credits: "", grade: "" });
      await load();
      alert(`Imported ${imported.length} course results. Incomplete course rows were skipped.`);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Could not import spreadsheet data.");
    } finally {
      setUploading(false);
    }
  }

  async function remove(id: string) {
    await supabase.from("courses").delete().eq("id", id);
    load();
  }

  const field = (k: keyof typeof form, placeholder: string) => (
    <input required className="rounded border p-2" placeholder={placeholder}
      value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
  );

  if (loading) return <p className="p-6">Loading...</p>;

  if (!school)
    return (
      <main className="mx-auto max-w-md space-y-3 p-6">
        <h1 className="text-xl font-bold">Choose your school</h1>
        <input className="w-full rounded border p-2" placeholder="Search..."
          value={q} onChange={(e) => setQ(e.target.value)} />
        {schools
          .filter((s) => s.name.toLowerCase().includes(q.toLowerCase()))
          .map((s) => (
            <button key={s.id} onClick={() => chooseSchool(s.id)}
              className="block w-full rounded border p-3 text-left">{s.name}</button>
          ))}
        {schools.length === 0 && <p>No schools added yet.</p>}
      </main>
    );

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">CGPA: {gpa(courses, school.grades).toFixed(2)}</h1>
          <p className="text-sm">{school.name}</p>
        </div>
        <div className="space-x-3">
          <button onClick={() => setSchool(null)}>Change school</button>
          <button onClick={() => supabase.auth.signOut().then(() => router.replace("/login"))}>
            Sign out
          </button>
        </div>
      </header>

      <ul>
        {bySemester(courses, school.grades).map((s) => (
          <li key={s.semester}>{s.semester}: {s.gpa.toFixed(2)}</li>
        ))}
      </ul>

      <form onSubmit={addCourse} className="grid grid-cols-2 gap-2">
        {field("semester", "Semester (e.g. Y1S1)")}
        {field("code", "Course code")}
        {field("credits", "Credit units")}
        {field("grade", "Grade (e.g. A)")}
        <button className="col-span-2 rounded border p-2">Add course</button>
      </form>

      <div className="rounded border p-3">
        <label className="mb-2 block text-sm font-medium">Import results spreadsheet</label>
        <input
          type="file"
          accept=".xlsx,.xls,.csv"
          disabled={uploading}
          className="block w-full text-sm"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void uploadResults(file);
            e.target.value = "";
          }}
        />
        <p className="mt-2 text-xs text-slate-600">
          Supports a flat table with Semester, Course Code, Credit Units, and Grade columns, or results grouped under level and semester headings.
        </p>
        {uploading && <p className="mt-2 text-sm">Importing spreadsheet...</p>}
      </div>

      <ul className="divide-y">
        {courses.map((c) => (
          <li key={c.id} className="flex justify-between py-2">
            <span>{c.semester} | {c.code} | {c.credits}u | {c.grade}</span>
            <button onClick={() => remove(c.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </main>
  );
}