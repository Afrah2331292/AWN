# AWN handover

This is the complete Student and Mentor application. Group Mentorship has intentionally not been implemented. The active Firestore rules are supplied for reference and the proposed availability rules are a separate review draft.

## Verification and rollout status

| Area | Status |
|---|---|
| Mentor availability in application code | Implemented. Only the manual availability status controls intake. The dashboard, directory, profile, matching, and request service use the new behavior. |
| Mentor availability on Firebase | Partially ready. The client writes `isAvailable` through the Firebase adapter, but the active rules reject that field and still enforce legacy counter checks. The proposed rules require review and Firebase integration testing. |
| Student dashboard recommendations | Implemented. The authenticated student profile and Firestore mentor query feed the existing matcher. Up to three available mentors are shown with their profile links and match reasons. Live Firebase reads and updates were not tested. |
| Existing mentorship workflows | The client preserves request history, pending replies, goals, tasks, progress, and completion. Full Firebase verification depends on the rules review below. |
| Admin removal | Confirmed. There are no Admin pages, routes, navigation entries, or Admin-only controls. |
| Demo Mode removal | Complete. The only application entry point uses Firebase Authentication. The project has no preview account, mock provider, demo storage listener, or environment switch. |

## Mentor availability and schema

- A mentor toggles **Accept new mentorship requests** on the dashboard. The application merges the boolean `isAvailable` into the mentor's existing `users/{uid}` document. New mentors get `true` when they complete their profile.
- A completed mentor profile with a missing `isAvailable` field is treated as Available. An incomplete profile, an explicit `false`, or an invalid status value is treated as Unavailable. That fallback requires no migration. Historical `capacity` and `remaining` fields can stay in place and are ignored by the client.
- Students can still find and view unavailable mentors. The client blocks new requests to them and the proposed rules check the current stored availability on request creation. Mentors can still accept or decline pending requests, view progress saved by students, and complete active mentorships. Accepting or completing a request changes the request document only.
- The existing free-text schedule is independent of availability. Requests still use the existing `requests` collection and data shape.

## Student dashboard recommendations

`src/pages/Student.jsx` uses the authenticated student's saved interests and needs. A Firestore snapshot listener in `src/services/db.js` supplies mentor profiles from the existing `users` collection. When a mentor changes availability or the student saves profile edits, the dashboard recomputes the list. The matcher awards two points per shared interest and two per shared need, uses the existing tag normalization, and returns at most three available mentors with a matching tag. The cards show real profile information and the tags that caused the match. Each opens `/student/mentors/:mentorId` and **View all mentors** opens the directory.

## Firestore rules review

The checked-in `firestore.rules` is unchanged. It allows the legacy counters on initial profile creation, validates them on mentor profile updates, checks `remaining > 0` when a student sends a request, requires the decrement transaction on acceptance, and checks the counters on completion. It does not permit `isAvailable` on mentor profile updates. As a result, the toggle and initial mentor-profile completion are rejected under these rules, acceptance fails with the new counter-free transaction, and request creation or completion can still depend on old counter values.

Review `firestore.availability.proposed.rules`. It allows mentor owners to save a boolean status on completed profiles, uses the same legacy fallback as the client, and removes counter checks from request transitions. It preserves role and ownership checks, request fields and message validation, request timestamps, and student tracking authorization. It does not require rewriting existing records. If your project has additional rules, review its actual rules before merging. Validate the proposal against a Firebase Emulator Suite or staging project before coordinating the app and rules release. The proposal was neither deployed nor verified against a live project.

In staging, verify email/password registration and login for both roles, legacy and new mentor profiles, an availability toggle across sessions, Firestore snapshot updates on the Student dashboard, and rejection of new requests to an unavailable mentor at the rules layer. Also verify acceptance of multiple pending students while unavailable, progress updates, and completion. Confirm that a user cannot read or update another user's private requests or change another mentor's availability.

## Install and connect Firebase

1. Install Node.js and npm. This handover was checked with Node.js 22 and npm 10.
2. From the project directory, run `npm ci`.
3. Copy `.env.example` to `.env`. In Firebase Console, open the existing project's web app settings under **Project settings → General → Your apps**. Copy the six web configuration values into their corresponding `VITE_FIREBASE_*` variables. Keep the actual file local.
4. Confirm that Email/Password is enabled under Firebase Authentication and the project uses the expected Firestore database. No service-account key is used by this browser client.
5. Run `npm run dev -- --port 5180 --strictPort` and open `http://localhost:5180`. Use `npm test` for unit tests, `npm run build` for a production build, and `npm run preview` to inspect that build locally. Serve `index.html` for client-side routes if you later configure hosting.

## Files changed in this handover

- **Modified:** `.env.example`, `.gitignore`, `README.md`, `package.json`, `vite.config.js`, `src/main.jsx`, `src/firebase.js`, `src/context/AuthContext.jsx`, `src/pages/Auth.jsx`, `src/components/Layout.jsx`, `src/styles.css`, `tests/matching.test.js`.
- **Created:** `HANDOVER.md`.
- **Moved:** `src/data/seed.js` to `tests/fixtures/matchingProfiles.js`. These sample profiles are used only in unit tests.
- **Deleted:** `src/demo/DemoControls.jsx`, `src/demo/DemoProvider.jsx`, `src/demo/enabled.js`, `src/demo/fixtures.js`, `src/demo/store.js`, `tests/demo.test.js`.
- The application availability and recommendations code and the pre-existing rules proposal were retained.

## Tests and limitations

- The matching suite passed all 13 tests, including availability eligibility, legacy fallback, tag deduplication, and top-three ranking. The production build succeeded. Vite reported its existing warning for a JavaScript chunk over 500 kB.
- A clean extraction of the source archive passed `npm ci` using the local npm cache, `npm test`, and `npm run build`. The build also succeeded with the obsolete preview flag set.
- Chromium verified the production login redirects for Student, Mentor, mentor directory, mentor profile, Learning Hub, and the former Admin URL. Old preview flags and stored identities did not grant access.
- An offline browser check used the application’s Firebase auth provider and data adapter with a temporary SDK substitute. Both roles reached their dashboards. The check covered recommendation links and matching reasons, availability updates, request gating, accepting multiple pending requests while unavailable, progress saving, and completion. The substitute was used only for verification and is outside the project and ZIP.
- There is no configured lint script.
- No real Firebase project was contacted. End-to-end Firebase Auth, Firestore behavior, and the compatibility of the proposed rules remain staging tasks.
