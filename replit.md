# Healthify

A Firebase-powered clinical health tracking web app for doctors and patients, with glassmorphism UI, dark/light theme, and mobile-first design.

## Run & Operate

- `pnpm --filter @workspace/healthify run dev` — run the web app (port 20290)
- `pnpm --filter @workspace/healthify run typecheck` — typecheck the frontend

## Stack

- React + Vite (artifact: `artifacts/healthify`)
- Firebase: Auth (Google Sign-In), Firestore, Storage
- Styling: Tailwind CSS v4, glassmorphism (`glass` CSS class, `aurora-bg` gradient)
- Forms: react-hook-form + zod
- Routing: wouter
- Animations: framer-motion
- Icons: lucide-react
- Toasts: shadcn/ui Toaster

## Where things live

- `artifacts/healthify/src/lib/firebase.ts` — Firebase app init, auth, googleProvider, storage, db exports
- `artifacts/healthify/src/lib/types.ts` — all shared TypeScript types (AppUser, DoctorReview, HealthRecord, etc.)
- `artifacts/healthify/src/lib/firestore.ts` — all Firestore CRUD helpers + real-time subscriptions
- `artifacts/healthify/src/contexts/AuthContext.tsx` — AuthProvider, useAuth hook
- `artifacts/healthify/src/components/layout/DashboardLayout.tsx` — sidebar + mobile nav
- `artifacts/healthify/src/index.css` — theme tokens + `glass` / `aurora-bg` utility classes

## Architecture decisions

- Firebase project: `healthify-c37b7`
- First user must be manually set `admin: true` in Firestore to bootstrap admin access
- Firestore data model: `users/{uid}`, `users/{uid}/reviews/{id}`, `users/{uid}/healthRecords/{id}`
- All Firestore writes include an `editLog` audit trail (editor uid/name, timestamp, field diffs)
- Patient records created by admin without Google Auth get a synthetic `uid` (`patient_<ts>_<random>`)

## Product

**Roles:** admin, doctor, patient

**Admin / Doctor views:**
- Dashboard with patient stats and recent activity
- Patients list with search (name / phone / email)
- Patient Detail: Personal Details (editable), Doctor's Reviews (text + image + voice), Health Records (BP / Sugar / Weight / Height / Document)
- Team management (admin only): search and promote users to doctor

**Patient views:**
- Dashboard with latest review and recent records
- Profile: Personal Details (self-editable), Doctor's Reviews (read-only), Health Records (self-add)

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Bootstrap admin: set `role: "admin"` and `status: "approved"` on the first user document in Firestore console
- Firebase Storage paths: `users/{patientId}/reviews/{filename}` and `users/{patientId}/records/{filename}`
- `Spinner` does not accept a `size` prop — use `className="w-N h-N"` instead
- `firestore.ts` audit diff casting: use `as unknown as Record<string, unknown>` pattern

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
