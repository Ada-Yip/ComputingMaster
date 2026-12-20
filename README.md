# ComputingMaster
PolyU COMP3421 Web Application Design and Development  Final Project

ComputingMaster is a full-stack MCQ practice platform for Computer Science students. Students practice questions by topic, receive instant marking and explanations, track progress on a dashboard, and save difficult questions to a notebook. Teachers can create and edit question sets for a topic.

- Live deployment: https://computingmaster.vercel.app
- Stack: HTML/CSS/JavaScript · Node.js + Express · PostgreSQL (Supabase) · Vercel

## Prerequisites
- Node.js 18+ and npm
- A Supabase project (hosted PostgreSQL)
- A modern browser (Chrome / Edge / Firefox / Safari)

## Install
From the repository root:
npm install

## Environment variables
Copy `.env.example` to `.env` and fill in:
DATABASE_URL=your_supabase_project_url
DATABASE_ANON_KEY=your_supabase_anon_key

## Database Setup
In the Supabase SQL Editor, run in order:
1. `database/schema.sql` — creates tables, constraints and indexes
2. `database/seed.sql` — inserts initial questions and test accounts
Tables: `users`, `questions`, `attempts`, `attempt_details`, `notebooks`.

## Run
npm start

## Test Accounts

| Role | Username | Password |
|---|---|---|
| Student | `student1` | `password123` |
| Student | `student2` | `password123` |
| Teacher | `teacher1` | `password123` |

## Main Flows

### Student

1. Log in as `student1`.
2. Start Practice → choose a topic.
3. Answer each question and Submit → instant feedback with explanation.
4. Star a question in practice → added to Notebook.
5. See Results → the attempt is saved.
6. View Dashboard → overall stats, topic radar chart, score history.
7. My Notebook → review question, correct answer text and explanation; click ★ to remove.

### Teacher

1. Log in as `teacher1`.
2. Add New Practice → enter topic, fill question cards (question text, options A–D, answer, explanation) → Confirm & Save.
3. Edit Existing Practice → choose a topic, prefilled cards; edit, add → Confirm & Save.
