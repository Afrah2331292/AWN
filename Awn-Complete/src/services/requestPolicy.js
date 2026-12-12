export const MAX_REQUEST_MESSAGE = 500;
export const MIN_REQUEST_MESSAGE = 20;
export const MAX_ACTIONS = 10;

export const isOpen = (request) => request.status === 'pending' || request.status === 'accepted';

export function requestMessage(message) {
  const note = message.trim();
  if (note.length < MIN_REQUEST_MESSAGE) {
    throw new Error(`Write at least ${MIN_REQUEST_MESSAGE} characters explaining why you are asking this mentor.`);
  }
  if (note.length > MAX_REQUEST_MESSAGE) {
    throw new Error(`Keep your message to ${MAX_REQUEST_MESSAGE} characters or fewer.`);
  }
  return note;
}
