# Awn

React (JavaScript) + Vite + Firebase Auth/Firestore. Student and Mentor dashboards, rule-based matching, OpenAlex and GitHub Learning Hub. Colors follow an approximation of KAU green and gold.

## Setup

1. Install Node.js and open a terminal in the folder containing `package.json`.
2. Run `npm ci`.
3. Copy `.env.example` to `.env` and fill in the existing Firebase project's web app settings from **Project settings → General → Your apps**. Keep Email/Password Authentication enabled.
4. Run `npm run dev -- --port 5180 --strictPort` and open `http://localhost:5180`.
5. Run `npm test` for the matching tests and `npm run build` for the production build.

See [HANDOVER.md](HANDOVER.md) for the required Firestore rules review and integration checks.

## Mentor directory and profiles
Students use **Mentors** to search by name, headline, expertise, or support area. **View more** opens the mentor's full profile page (`/student/mentors/:id`) with bio, education, years of experience, certificates, schedule and CV link. Mentors fill these in from **Edit profile**.

## Mentor availability

Mentors use **Accept new mentorship requests** on their dashboard. Turning it off keeps their profile visible in the directory and takes it out of student recommendations. Mentors can still answer pending requests, work with accepted students, and complete mentorships.

New mentors are Available after completing their profile. A completed legacy profile without `isAvailable` defaults to Available, regardless of its old capacity fields. An incomplete profile is Unavailable.

## Request lifecycle
`pending` -> `accepted` -> `completed`, or `pending` -> `declined` / `cancelled`.
- A student **must** write a message (20-500 characters) explaining why they want the mentor. This is enforced in the form, in `services/db.js`, and in `firestore.rules`.
- Before sending, accepting, declining, cancelling or finishing, an "Are you sure?" dialog (`components/ConfirmDialog.jsx`) explains what will happen.
- The student can **cancel** a request from the dashboard any time until the mentor accepts it.
- The mentor can press **Finish mentorship** on an accepted student when the work is done. The request becomes `completed` and the student can send a new request. Accepting, declining, and finishing requests never changes the mentor’s availability.

## Firestore rules review

`firestore.rules` still uses the old capacity system. It allows the two legacy fields on creation, allows and validates them on mentor profile updates, checks `remaining > 0` on request creation, requires an atomic decrement on acceptance, and checks the legacy counters on completion.

`firestore.availability.proposed.rules` is a separate review draft. It permits an owner to save a boolean availability status on a completed mentor profile, applies the same legacy fallback on new request creation, and removes counter checks from accept and finish transitions. The proposal leaves existing counter fields untouched and keeps the role, ownership, allowed field, message, timestamp, and tracking checks. The live workflow requires the reviewed rules to be applied.

## Requirement map
| Req | Where |
|---|---|
| 1-5 | `src/pages/Student.jsx` (profile, top 3, one request, status, goal + up to 10 actions) |
| 6-9 | `src/pages/Mentor.jsx` (profile, requests, recommended students, manual availability and request transactions in `services/db.js`) |
| 10-13, 17 | `src/matching.js` (score, availability filter, top 3, meeting format, "no match yet") |
| Auth/roles | `context/AuthContext.jsx`, `components/Guard.jsx` |
| Learning Hub | `src/pages/Learning.jsx`, `services/apis.js` |

## Matching decisions
`Score = 2 x shared field tags + 2 x shared need tags`. Field tags are compared with mentor expertise. Need tags are compared with mentor expertise and support areas. Students see "no match yet" when no available mentor shares a relevant tag.
