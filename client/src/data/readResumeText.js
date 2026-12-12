import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = workerUrl;

export async function readResumeText(file, signal) {
  if (file.size > 4 * 1024 * 1024) throw new Error('Choose a résumé PDF up to 4 MB.');
  const task = getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  let destruction;
  const destroy = () => {
    destruction ??= task.destroy().catch(() => {});
    return destruction;
  };
  signal?.addEventListener('abort', destroy, { once: true });
  try {
    signal?.throwIfAborted();
    const pdf = await task.promise;
    if (pdf.numPages > 15) throw new Error('Choose a résumé PDF with up to 15 pages.');
    const pages = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const { items } = await page.getTextContent();
      pages.push(items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('').trim());
    }
    const text = pages.join('\n').trim();
    if (!text) throw new Error('This PDF has no selectable text. Paste the résumé text instead.');
    if (text.length > 18000) throw new Error('The extracted résumé exceeds 18,000 characters. Paste a shorter version.');
    return text;
  } catch (error) {
    if (signal?.aborted) throw new Error('Reading the PDF timed out. Try a smaller PDF or paste the résumé text.');
    throw error;
  } finally {
    signal?.removeEventListener('abort', destroy);
    await destroy();
  }
}
