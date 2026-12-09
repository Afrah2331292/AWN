# Awn

React (JavaScript) + Vite + Firebase Auth/Firestore. Student, Mentor and Admin dashboards, rule-based matching, OpenAlex and GitHub Learning Hub. Colors follow an approximation of KAU green and gold.

## Setup
1. Install Node.js and open a terminal in the folder containing `package.json`.
2. Run `npm ci` and `npm run dev -- --port 5180 --strictPort`.
3. Open `http://localhost:5180` and sign in. The development copy uses the Firebase web settings in `.env`. For another Firebase project, fill out `.env.example` and save the result as `.env`.
4. In Firebase Console keep Email/Password Authentication enabled. If your project still uses the prior student/mentor rules, publish the supplied `firestore.rules` to the default Firestore database to enable CV links and request messages. If you have added custom rules, merge the `cvUrl` and `message` validations into those rules.
5. `npm test` runs the matching tests. `npm run build` creates the production build.

## Mentor directory and profiles
Students use **Mentors** to search by name, headline, expertise, or support area. **View more** opens the mentor's full profile page (`/student/mentors/:id`) with bio, education, years of experience, certificates, availability and CV link. Mentors fill these in from **Edit profile**.

## Request lifecycle
`pending` -> `accepted` -> `completed`, or `pending` -> `declined` / `cancelled`.
- A student **must** write a message (20-500 characters) explaining why they want the mentor. This is enforced in the form, in `services/db.js`, and in `firestore.rules`.
- Before sending, accepting, declining, cancelling or finishing, an "Are you sure?" dialog (`components/ConfirmDialog.jsx`) explains what will happen.
- The student can **cancel** a request from the dashboard any time until the mentor accepts it.
- The mentor can press **Finish mentorship** on an accepted student when the work is done. The request becomes `completed`, one spot returns to the mentor (capped at capacity), and the student can send a new request.

**Important:** publish the updated `firestore.rules` to Firebase, otherwise the new profile fields, cancel and finish actions will be rejected.

## Creating an admin
The supplied rules cover the student and mentor workflows. The admin dashboard requires additional role-specific Firestore permissions for its queries and seed operation.

Register normally, then in Firestore open `users/<your uid>` and change `role` to `admin`. Log in, open the Admin dashboard and press **Load mock data** to create the 10 students and 5 mentors.
Seeded profiles are data only (no login). Real students/mentors who register appear alongside them.

## Requirement map
| Req | Where |
|---|---|
| 1-5 | `src/pages/Student.jsx` (profile, top 3, one request, status, goal + up to 10 actions) |
| 6-9 | `src/pages/Mentor.jsx` (profile, requests, recommended students, capacity -1 on accept and +1 on finish via Firestore transactions in `services/db.js`) |
| 10-13, 17 | `src/matching.js` (score, capacity filter, top 3, meeting format, "no match yet") |
| 14-15 | `src/pages/Admin.jsx` |
| 16 | `src/data/seed.js` + Admin "Load mock data" |
| Auth/roles | `context/AuthContext.jsx`, `components/Guard.jsx` |
| Learning Hub | `src/pages/Learning.jsx`, `services/apis.js` |

## Matching decisions
`Score = 2 x shared field tags + 2 x shared need tags + 1 x capacity>0`. Field tags are compared with mentor expertise; need tags with mentor expertise plus support areas. A mentor is only recommended if at least one tag is shared (otherwise the student sees "no match yet" and stays on the admin unmatched list).
