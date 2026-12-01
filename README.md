# Stride

Stride is a student-focused CGPA tracker. Keep course results together, follow GPA changes over time, and set a personal GPA goal.

## What you can do

- Calculate a weighted cumulative GPA using your institution's grade scale.
- Use UNIZIK's 5-point grading scale (A=5 through F=0).
- Estimate degree classification for University of Ibadan students admitted from 2016/17 onward and University of Ilorin B.Eng. Computer Engineering students.
- Add and remove course results, or search and filter the course list.
- Clear all course results after confirmation to start a fresh record.
- Import results from `.xlsx`, `.xls`, or `.csv` spreadsheets; existing course/semester pairs and duplicate rows in the file are skipped.
- Export your course record as an Excel workbook.
- Review credits earned and GPA by semester.
- Set a GPA goal, saved locally in your browser.

## Run locally

Install dependencies and add your Supabase project URL and publishable key to `.env.local`:

```text
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Then start the development server:

```bash
npm install
npm run dev
```

The app uses Supabase Auth and the configured `schools`, `profiles`, and `courses` tables. Configure access policies for your project before using real student records.

## Add supported university grading schemes

Run [`supabase/seeds/nigerian-universities.sql`](./supabase/seeds/nigerian-universities.sql) in the Supabase SQL Editor to add University of Ibadan's 2016/17+ 4-point scale and University of Ilorin's B.Eng. Computer Engineering 5-point scale. The seed expects `public.schools` to have `name`, JSONB `grades`, and an automatically generated `id`; it skips rows with matching names when re-run.

Classification bands are shown as current GPA estimates, not awarded degrees. The Ibadan 4-point rules differ for students admitted before 2016/17, and the Ilorin source covers B.Eng. Computer Engineering specifically. Other institutions show no classification unless their official bands have been verified.

Sources:

- [University of Ibadan: new grading system and degree classifications](https://ui.edu.ng/news/re-newly-approved-grading-system-and-minimum-units-be-registered-and-passed-students-each)
- [University of Ilorin, Computer Engineering: grading system and degree classifications](https://cpe.engineering.unilorin.edu.ng/about/curriculum-program/)
