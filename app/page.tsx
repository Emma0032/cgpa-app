"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { gpa, bySemester, type Course, type Scale } from "@/lib/cgpa";

type School = { id: string; name: string; grades: Scale };

export default function Home() {
  const router = useRouter();
  const [schools, setSchools] = useState<School[]>([]);
  const [school, setSchool] = useState<School | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [form, setForm] = useState({ semester: "", code: "", credits: "", grade: "" });

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.replace("/login");

    const { data: all } = await supabase.from("schools").select("*").order("name");
    setSchools(all ?? []);

    const { data: profile } = await supabase.from("profiles").select("school_id").maybeSingle();
    setSchool(all?.find((s) => s.id === profile?.school_id) ?? null);

    const { data: c } = await supabase.from("courses").select("*").order("created_at");
    setCourses(c ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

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