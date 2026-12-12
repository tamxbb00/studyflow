/* Reads the text on scanned pages (English and Tamil), in the browser. The first time, the browser downloads the language data. */
export async function ocrPages(canvases: HTMLCanvasElement[], onProgress?: (done: number, total: number) => void): Promise<string> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng+tam')
  let text = ''
  try {
    for (let i = 0; i < canvases.length; i++) {
      const { data } = await worker.recognize(canvases[i])
      text += `${data.text}\n`
      onProgress?.(i + 1, canvases.length)
    }
  } finally {
    await worker.terminate()
  }
  return text.slice(0, 20000)
}

/* Same as ocrPages, but takes the saved page images one by one, so many pages never sit in memory as big canvases at once. */
export async function ocrBlobs(blobs: Blob[], onProgress?: (done: number, total: number) => void): Promise<string> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng+tam')
  let text = ''
  try {
    for (let i = 0; i < blobs.length; i++) {
      const { data } = await worker.recognize(blobs[i])
      text += `${data.text}\n`
      onProgress?.(i + 1, blobs.length)
      if (text.length >= 20000) break
    }
  } finally {
    await worker.terminate()
  }
  return text.slice(0, 20000)
}