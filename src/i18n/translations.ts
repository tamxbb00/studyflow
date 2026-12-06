export type Lang = 'en' | 'ta'

/* Every word the student sees lives here, once in English and once in Tamil.
   To add a new sentence: add it to `en`, then add the Tamil to `ta` (TypeScript will remind you). */
const en = {
  navHome: 'Home',
  navSubjects: 'My Subjects',
  welcome: 'Welcome to StudyFlow',
  welcomeBack: 'Welcome back, {name}',
  tagline: 'Your subjects, notes and study plan in one calm place.',
  signIn: 'Sign in with Google',
  checkingSignIn: 'Checking your sign-in...',
  openSubjects: 'Open My Subjects',
  signInProblem: 'Sign-in problem: {message}',
  logOut: 'Log out',
  loading: 'Loading...',
  subjectsTitle: 'My Subjects',
  switchToLight: 'Switch to light mode',
  switchToDark: 'Switch to dark mode',
  lightMode: 'Light mode',
  darkMode: 'Dark mode',
  otherLanguage: 'தமிழ்', // the button shows the language you will switch TO
  switchLanguage: 'Switch to Tamil',
}

type Dict = typeof en

const ta: Dict = {
  navHome: 'முகப்பு',
  navSubjects: 'என் பாடங்கள்',
  welcome: 'StudyFlow-க்கு வரவேற்கிறோம்',
  welcomeBack: 'மீண்டும் வருக, {name}',
  tagline: 'உங்கள் பாடங்கள், குறிப்புகள், படிப்புத் திட்டம் எல்லாம் ஒரே அமைதியான இடத்தில்.',
  signIn: 'Google மூலம் உள்நுழைக',
  checkingSignIn: 'உள்நுழைவைச் சரிபார்க்கிறது...',
  openSubjects: 'என் பாடங்களைத் திற',
  signInProblem: 'உள்நுழைவுச் சிக்கல்: {message}',
  logOut: 'வெளியேறு',
  loading: 'ஏற்றுகிறது...',
  subjectsTitle: 'என் பாடங்கள்',
  switchToLight: 'ஒளி பயன்முறைக்கு மாற்று',
  switchToDark: 'இருள் பயன்முறைக்கு மாற்று',
  lightMode: 'ஒளி பயன்முறை',
  darkMode: 'இருள் பயன்முறை',
  otherLanguage: 'English',
  switchLanguage: 'ஆங்கிலத்துக்கு மாற்று',
}

export type Key = keyof Dict
export const dictionaries: Record<Lang, Dict> = { en, ta }