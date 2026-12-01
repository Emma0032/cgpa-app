# Stride

Stride is a student-focused CGPA tracker. Keep course results together, follow GPA changes over time, and set a personal GPA goal.

## What you can do

- Calculate a weighted cumulative GPA using your institution's grade scale.
- Use UNIZIK's 5-point grading scale (A=5 through F=0).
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
