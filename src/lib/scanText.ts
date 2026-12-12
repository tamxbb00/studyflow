import { useLang } from '../i18n/langContext'

/* Words used only by the multi-page scanner, in English and Tamil. Kept here so the main translations file stays untouched. */
const EN = {
  howMany: 'How many pages do you want to scan?',
  few: 'Few pages',
  fewHint: 'One page at a time. You can adjust the corners of each page.',
  many: 'Many pages',
  manyHint: 'Choose many photos at once, or keep the camera open and scan page after page.',
  change: 'Change',
  addPage: 'Add page',
  choosePhotos: 'Choose many photos',
  camera: 'Scan with the camera',
  cameraTitle: 'Scanning',
  capture: 'Capture page',
  done: 'Done',
  counter: 'Pages: {count}',
  working: 'Adding page {done} of {total}...',
  pending: '{count} being processed...',
  earlier: 'Move earlier',
  later: 'Move later',
  remove: 'Delete page',
  view: 'View page',
  close: 'Close',
  cameraDenied: 'The camera is not allowed. Allow the camera for this site, or use "Choose many photos".',
  cameraMissing: 'This browser cannot open the camera here. Use "Choose many photos" instead.',
  tooMany: 'Only {max} pages fit in one PDF. The extra photos were skipped.',
  failedSome: '{count} photo(s) could not be opened.',
  save: 'Save',
  slowOcr: 'Reading many pages takes a while on a phone. Untick this to save faster.',
  reorderHint: 'Use the arrows to change the order. The PDF follows this order.',
  phoneCamera: 'Take a photo with the phone camera',
  cameraHint: 'Tap the round button for each page. The camera stays open.',
  navScan: 'Scan',
  scanPagesBtn: 'Scan pages',
  targetHint: 'These pages will be saved in the notes of the place you came from.',
  backToNotes: 'Back to my notes',
  savedThere: 'Saved. Your scan is in the notes now.',
}

const TA: typeof EN = {
  howMany: 'எத்தனை பக்கங்களை ஸ்கேன் செய்ய வேண்டும்?',
  few: 'சில பக்கங்கள்',
  fewHint: 'ஒவ்வொரு பக்கமாக. ஒவ்வொரு பக்கத்தின் மூலைகளையும் சரிசெய்யலாம்.',
  many: 'நிறைய பக்கங்கள்',
  manyHint: 'ஒரே நேரத்தில் பல புகைப்படங்களைத் தேர்ந்தெடுங்கள், அல்லது கேமராவைத் திறந்து வைத்து தொடர்ந்து ஸ்கேன் செய்யுங்கள்.',
  change: 'மாற்று',
  addPage: 'பக்கம் சேர்',
  choosePhotos: 'பல புகைப்படங்களைத் தேர்ந்தெடு',
  camera: 'கேமராவில் ஸ்கேன் செய்',
  cameraTitle: 'ஸ்கேன் செய்கிறது',
  capture: 'பக்கத்தைப் படம் எடு',
  done: 'முடிந்தது',
  counter: 'பக்கங்கள்: {count}',
  working: 'பக்கம் {done} / {total} சேர்க்கப்படுகிறது...',
  pending: '{count} பக்கங்கள் தயாராகின்றன...',
  earlier: 'முன்னே நகர்த்து',
  later: 'பின்னே நகர்த்து',
  remove: 'பக்கத்தை நீக்கு',
  view: 'பக்கத்தைப் பார்',
  close: 'மூடு',
  cameraDenied: 'கேமராவுக்கு அனுமதி இல்லை. இந்தத் தளத்திற்கு கேமராவை அனுமதியுங்கள், அல்லது "பல புகைப்படங்களைத் தேர்ந்தெடு" பயன்படுத்துங்கள்.',
  cameraMissing: 'இங்கே இந்த உலாவியால் கேமராவைத் திறக்க முடியவில்லை. "பல புகைப்படங்களைத் தேர்ந்தெடு" பயன்படுத்துங்கள்.',
  tooMany: 'ஒரு PDF-ல் {max} பக்கங்கள் மட்டுமே சேரும். மீதமுள்ள புகைப்படங்கள் தவிர்க்கப்பட்டன.',
  failedSome: '{count} புகைப்படம் திறக்க முடியவில்லை.',
  save: 'சேமி',
  slowOcr: 'நிறைய பக்கங்களைப் படிக்க தொலைபேசியில் நேரம் ஆகும். விரைவாகச் சேமிக்க இந்தத் தேர்வை நீக்குங்கள்.',
  reorderHint: 'வரிசையை மாற்ற அம்புகளைப் பயன்படுத்துங்கள். PDF இதே வரிசையில் இருக்கும்.',
  phoneCamera: 'தொலைபேசி கேமராவில் படம் எடு',
  cameraHint: 'ஒவ்வொரு பக்கத்திற்கும் வட்டப் பொத்தானைத் தட்டுங்கள். கேமரா திறந்தே இருக்கும்.',
  navScan: 'ஸ்கேன்',
  scanPagesBtn: 'பக்கங்களை ஸ்கேன் செய்',
  targetHint: 'இந்தப் பக்கங்கள் நீங்கள் வந்த இடத்தின் குறிப்புகளில் சேமிக்கப்படும்.',
  backToNotes: 'என் குறிப்புகளுக்குத் திரும்பு',
  savedThere: 'சேமிக்கப்பட்டது. உங்கள் ஸ்கேன் இப்போது குறிப்புகளில் உள்ளது.',
}

export type ScanKey = keyof typeof EN

export function useScanText(): (key: ScanKey, vars?: Record<string, string | number>) => string {
  const { lang } = useLang()
  return (key, vars) => {
    let s = (lang === 'ta' ? TA : EN)[key]
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v))
    return s
  }
}