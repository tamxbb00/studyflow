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