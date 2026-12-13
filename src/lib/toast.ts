/* The tick pop-ups. Any code, even plain functions, can call notify() or report(); the <Toasts /> component shows the pop-up.
   A green tick means it worked, a red cross means it failed. The words come in English and Tamil. */
const EN = {
  uploaded: 'File saved',
  uploadedSmaller: 'File saved. Compressed from {from} to {to}',
  renamed: 'Renamed',
  moved: 'Moved',
  deleted: 'Deleted',
  folderCreated: 'Folder created',
  folderDeleted: 'Folder deleted',
  taskAdded: 'Task added',
  taskDone: 'Task done',
  taskDeleted: 'Task deleted',
  taskMoved: 'Moved to tomorrow',
  saved: 'Saved',
  cardsSaved: 'Flashcards saved',
  answerReady: 'Answer ready',
  pagesAdded: '{count} page(s) added',
  indexed: 'Search updated for {count} note(s)',
  badType: 'This file type is not allowed',
  tooBig: 'The file is too big (10 MB at most)',
  quotaFull: 'Your storage is full',
  failed: 'Something went wrong: {message}',
  aiLimit: 'You used all your AI helps for today',
  aiSignin: 'Please sign in again',
  aiNetwork: 'No internet connection',
  aiUnavailable: 'The AI helpers are busy or not set up',
  aiBad: 'That could not be sent to the AI',
  photoFailed: 'Could not open that photo',
  ocrFailed: 'Could not read the text on the pages',
}

const TA: typeof EN = {
  uploaded: 'கோப்பு சேமிக்கப்பட்டது',
  uploadedSmaller: 'கோப்பு சேமிக்கப்பட்டது. {from} இலிருந்து {to} ஆகச் சுருக்கப்பட்டது',
  renamed: 'பெயர் மாற்றப்பட்டது',
  moved: 'நகர்த்தப்பட்டது',
  deleted: 'நீக்கப்பட்டது',
  folderCreated: 'கோப்புறை உருவாக்கப்பட்டது',
  folderDeleted: 'கோப்புறை நீக்கப்பட்டது',
  taskAdded: 'பணி சேர்க்கப்பட்டது',
  taskDone: 'பணி முடிந்தது',
  taskDeleted: 'பணி நீக்கப்பட்டது',
  taskMoved: 'நாளைக்கு மாற்றப்பட்டது',
  saved: 'சேமிக்கப்பட்டது',
  cardsSaved: 'ஃபிளாஷ் கார்டுகள் சேமிக்கப்பட்டன',
  answerReady: 'பதில் தயார்',
  pagesAdded: '{count} பக்கம் சேர்க்கப்பட்டது',
  indexed: '{count} குறிப்புகளுக்கு தேடல் புதுப்பிக்கப்பட்டது',
  badType: 'இந்த கோப்பு வகை அனுமதிக்கப்படவில்லை',
  tooBig: 'கோப்பு மிகப் பெரியது (அதிகபட்சம் 10 MB)',
  quotaFull: 'உங்கள் சேமிப்பிடம் நிரம்பிவிட்டது',
  failed: 'ஏதோ தவறு நடந்தது: {message}',
  aiLimit: 'இன்றைய AI உதவிகள் அனைத்தையும் பயன்படுத்திவிட்டீர்கள்',
  aiSignin: 'மீண்டும் உள்நுழையுங்கள்',
  aiNetwork: 'இணைய இணைப்பு இல்லை',
  aiUnavailable: 'AI உதவியாளர்கள் பிஸியாக உள்ளனர் அல்லது அமைக்கப்படவில்லை',
  aiBad: 'அதை AI-க்கு அனுப்ப முடியவில்லை',
  photoFailed: 'அந்தப் புகைப்படத்தைத் திறக்க முடியவில்லை',
  ocrFailed: 'பக்கங்களில் உள்ள உரையைப் படிக்க முடியவில்லை',
}

export type ToastKey = keyof typeof EN
export type ToastVars = Record<string, string | number>
export type ToastEvent = { id: number; kind: 'ok' | 'fail'; key: ToastKey; vars?: ToastVars }

const bus = new EventTarget()
let next = 1

export function notify(kind: 'ok' | 'fail', key: ToastKey, vars?: ToastVars): void {
  bus.dispatchEvent(new CustomEvent<ToastEvent>('toast', { detail: { id: next++, kind, key, vars } }))
}

export function onToast(handler: (e: ToastEvent) => void): () => void {
  const fn = (e: Event) => handler((e as CustomEvent<ToastEvent>).detail)
  bus.addEventListener('toast', fn)
  return () => bus.removeEventListener('toast', fn)
}

export function toastText(lang: 'en' | 'ta', key: ToastKey, vars?: ToastVars): string {
  let s = (lang === 'ta' ? TA : EN)[key]
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v))
  return s
}

/* Shows a tick when `problem` is null (it worked) or a cross when it is a message. Returns problem unchanged, so it can wrap a result.
   Pass null as okKey for actions that should only speak up when they fail. */
export function report<T extends string | null>(problem: T, okKey: ToastKey | null): T {
  if (problem === null) {
    if (okKey) notify('ok', okKey)
  } else if (problem === 'type') notify('fail', 'badType')
  else if (problem === 'size') notify('fail', 'tooBig')
  else if (problem === 'quota') notify('fail', 'quotaFull')
  else notify('fail', 'failed', { message: problem })
  return problem
}

/* Same as report, for a promise that gives back null or a problem message. */
export async function track(p: Promise<string | null>, okKey: ToastKey | null): Promise<string | null> {
  return report(await p, okKey)
}