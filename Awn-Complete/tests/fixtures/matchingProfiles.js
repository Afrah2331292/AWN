const S = (i, name, fields, goal, needs, skills) => ({ id: `seed-student-${i}`, role: 'student', name, fields, goal, needs, skills, profileComplete: true });
const M = (i, name, expertise, experience, support, isAvailable = true) => ({ id: `seed-mentor-${i}`, role: 'mentor', name, expertise, experience, support, isAvailable, profileComplete: true });
export const SEED_USERS = [
  S(1, 'Lama A.', ['computer science', 'ai'], 'Get into an international AI research internship', ['research'], ['python', 'statistics']),
  S(2, 'Faisal M.', ['entrepreneurship'], 'Launch a student startup', ['pitch', 'feedback'], ['marketing']),
  S(3, 'Reem K.', ['computer science', 'web'], 'Land a software internship', ['interview', 'internship'], ['javascript', 'react']),
  S(4, 'Khalid S.', ['ai', 'data science'], 'Publish a first paper', ['writing', 'research'], ['python']),
  S(5, 'Nada H.', ['entrepreneurship', 'design'], 'Prepare for a startup competition', ['pitch', 'fundraising'], ['figma']),
  S(6, 'Omar B.', ['computer science'], 'Improve problem solving', ['competitive programming', 'interview'], ['c++']),
  S(7, 'Sara T.', ['biology'], 'Join a research lab', ['research', 'writing'], ['lab work']),
  S(8, 'Majed R.', ['finance'], 'Understand early-stage funding', ['fundraising'], ['excel']),
  S(9, 'Hana F.', ['data science'], 'Build a portfolio', ['document', 'feedback'], ['sql', 'python']),
  S(10, 'Yara N.', ['architecture'], 'Get career direction', ['career'], ['sketching'])];
export const SEED_MENTORS = [
  M(1, 'Yousef T.', ['competitive programming', 'internship', 'computer science'], 'Senior student, ICPC finalist', ['interview prep', 'interview', 'course guidance']),
  M(2, 'Dr. Noura S.', ['ai', 'machine learning', 'research'], 'Faculty researcher in AI', ['research guidance', 'academic writing', 'writing', 'validation']),
  M(3, 'Omar K.', ['entrepreneurship', 'startups', 'pitch'], 'Graduate and ex-founder', ['pitching', 'fundraising', 'feedback']),
  M(4, 'Dr. Huda M.', ['biology', 'research'], 'Lab director', ['research', 'writing'], false),
  M(5, 'Ali Z.', ['data science', 'finance', 'web'], 'Industry data lead', ['document', 'career', 'feedback'])];
