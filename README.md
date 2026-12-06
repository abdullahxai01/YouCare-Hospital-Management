# YouCare / MediFlow

The current implementation provides a PostgreSQL-backed NestJS foundation and staff sign-in for the local academic demo.

## Run locally

1. Use Node.js 24 and PostgreSQL. Create `hospital_db` if needed.
2. In `backend`, copy `.env.example` to `.env` if needed and enter your local PostgreSQL password. Run `npm ci` and `npm run start:dev`.
3. In `frontend`, run `npm ci` and `npm run dev`. Open http://localhost:5173.
4. Use a development sign-in button to seed and sign in to a demo account. Demo accounts use the mediflow.com domain with the local parts admin, reception, doctor, cardio, lab, and billing. The demo password is 123456.

Run `npm run build` in each application to compile it. The API uses port 3000.

See PROJECT_SPEC.md for requirements and PROGRESS.md for verified implementation status.
