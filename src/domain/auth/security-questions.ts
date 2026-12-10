/**
 * The recovery questions, copied from `security_questions()` in
 * supabase/migrations/20261106010000_password_recovery.sql. The database
 * deliberately does not expose that function to the app, so the list lives
 * here too and is validated again on the server.
 */
export const SECURITY_QUESTIONS = [
  "What is your mother's maiden name?",
  'What was the name of your first school?',
  'What is the name of your first pet?',
  'What city were you born in?',
  'What was the registration number of your first vehicle?',
  'What is the name of your favourite childhood teacher?',
] as const;
