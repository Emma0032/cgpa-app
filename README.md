# Stride

Stride is a student-focused CGPA tracker. Keep course results together, follow GPA changes over time, and set a personal GPA goal.

## What you can do

- Calculate a weighted cumulative GPA using your institution's grade scale.
- Use UNIZIK's 5-point grading scale (A=5 through F=0).
- Estimate degree classification for University of Ibadan using its published 4-point bands.
- Add and remove course results, or search and filter the course list.
- Save institution, grading scale, academic calendar, program, current level/term, and optional graduation credits to your profile.
- Add several courses for the same year and term in one submission.
- Track degree-credit progress when a graduation-credit target is set.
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

Before deploying the academic profile fields, run [`supabase/academic-profile-fields.sql`](./supabase/academic-profile-fields.sql) in the Supabase SQL Editor. Existing profile RLS policies remain responsible for restricting profile access to its owner.

## Add supported university grading schemes

Run [`supabase/seeds/nigerian-universities.sql`](./supabase/seeds/nigerian-universities.sql) in the Supabase SQL Editor to add the federal universities listed by the NUC. Each row uses only the university's name. Other than University of Ibadan's published 4-point scheme, the added universities are assumed to use a 5-point A-to-F scale; verify a university's actual grading regulations before relying on calculations. The seed expects `public.schools` to have `name`, JSONB `grades`, and an automatically generated `id`; it skips rows with matching names when re-run.

Classification bands are shown as current GPA estimates, not awarded degrees. Ibadan's published 4-point scheme and classification apply to intakes from 2016/17 onward; older regulations may differ. Other institutions show no classification unless their official bands have been verified.

Sources:

- [University of Ibadan: new grading system and degree classifications](https://ui.edu.ng/news/re-newly-approved-grading-system-and-minimum-units-be-registered-and-passed-students-each)
- [NUC: Federal Universities](https://www.nuc.edu.ng/nigerian-univerisities/federal-univeristies/)
