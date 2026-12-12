// Completed profiles created before the toggle default to accepting requests.
export function isMentorAvailable(mentor) {
  return mentor?.profileComplete === true
    && (mentor.isAvailable === undefined || mentor.isAvailable === true);
}
