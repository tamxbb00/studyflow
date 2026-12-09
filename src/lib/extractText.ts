/* Reads a little of the text inside a file, in the browser, so auto-sort, search and AI can use the content and not only the file name.
   Text files, PDFs with real text, and Word (.docx) and PowerPoint (.pptx) files work. Old .doc and .ppt files do not. Scanned pages and photos give no text, so only their file name is used. */

const LIMIT = 20000

export async function extractText(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  try {
    if (ext === 'txt') return (await file.text()).slice(0, LIMIT)
    if (ext === 'pdf') return await pdfText(file)
    if (ext === 'docx' || ext === 'pptx') return await officeText(file, ext)
  } catch {
    /* a damaged or protected file: fall back to the file name */
  }
  return ''
}

async function pdfText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
  let text = ''
  const pages = Math.min(doc.numPages, 5)
  for (let i = 1; i <= pages && text.length < LIMIT; i++) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    text += content.items.map((it) => ('str' in it ? it.str : '')).join(' ') + ' '
  }
  return text.slice(0, LIMIT)
}

/* A .docx or .pptx file is a zip of XML files. The text sits between the tags. */
async function officeText(file: File, kind: 'docx' | 'pptx'): Promise<string> {
  const { unzipSync, strFromU8 } = await import('fflate')
  const wanted = kind === 'docx' ? /^word\/document\.xml$/ : /^ppt\/slides\/slide\d+\.xml$/
  const parts = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: (f) => wanted.test(f.name) })
  const names = Object.keys(parts).sort((a, b) => (a.match(/\d+/g)?.[0] ?? '0').padStart(6, '0').localeCompare((b.match(/\d+/g)?.[0] ?? '0').padStart(6, '0')))
  let text = ''
  for (const name of names) {
    const xml = strFromU8(parts[name])
    text += xml.replace(/<\/(?:w|a):p>/g, '\n').replace(/<[^>]+>/g, '') + '\n'
    if (text.length >= LIMIT) break
  }
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .slice(0, LIMIT)
}