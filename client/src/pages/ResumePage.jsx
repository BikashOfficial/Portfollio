import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Download, FileText, Minus, Plus } from 'lucide-react';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { getCachedPortfolio, loadPortfolio } from '../data/portfolio';
import './resume.css';

GlobalWorkerOptions.workerSrc = workerUrl;

export default function ResumePage() {
  const [profile, setProfile] = useState(null);
  const [pdf, setPdf] = useState(null);
  const [download, setDownload] = useState('');
  const [error, setError] = useState('');
  const [pageError, setPageError] = useState('');
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const canvas = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    let task;
    let objectUrl;
    const active = () => !controller.signal.aborted;

    async function load() {
      const { profile: saved } = await loadPortfolio().catch(getCachedPortfolio);
      if (!active()) return;
      setProfile(saved);
      if (!saved.resumePdf) throw new Error('There is no uploaded PDF available.');
      const response = await fetch(saved.resumePdf, { signal: controller.signal });
      if (response.status === 401 || response.status === 403) {
        throw new Error('Cloudinary is blocking public access to this PDF.');
      }
      if (!response.ok) throw new Error('The resume PDF could not be loaded.');
      const file = await response.blob();
      const bytes = await file.arrayBuffer();
      if (!active()) return;
      task = getDocument({ data: bytes, isEvalSupported: false });
      const document = await task.promise;
      if (!active()) return;
      objectUrl = URL.createObjectURL(new Blob([file], { type: 'application/pdf' }));
      setDownload(objectUrl);
      setPdf(document);
    }
    load().catch(err => { if (active()) setError(err.message || 'The resume could not be loaded.'); });
    return () => {
      controller.abort();
      task?.destroy().catch(() => {});
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  useEffect(() => {
    if (!pdf) return;
    let active = true;
    let rendering;
    setPageError('');
    pdf.getPage(page).then(pdfPage => {
      if (!active) return;
      const viewport = pdfPage.getViewport({ scale: 1.6 * zoom });
      canvas.current.width = Math.ceil(viewport.width);
      canvas.current.height = Math.ceil(viewport.height);
      canvas.current.style.setProperty('--page-width', (viewport.width / 1.6) + 'px');
      canvas.current.style.setProperty('--page-zoom', zoom);
      rendering = pdfPage.render({ canvas: canvas.current, viewport });
      return rendering.promise;
    }).catch(() => { if (active) setPageError('This page could not be rendered. You can still download the PDF.'); });
    return () => { active = false; rendering?.cancel(); };
  }, [pdf, page, zoom]);

  return <main className="resume-viewer">
    <header>
      <a href="/"><ArrowLeft size={18} /> Portfolio</a>
      <h1><FileText size={20} /> Resume</h1>
      {download && <a className="resume-download" href={download} download="resume.pdf"><Download size={18} /> Download</a>}
    </header>
    {pdf && <nav aria-label="PDF controls">
      <button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft /></button>
      <span aria-live="polite">{page} / {pdf.numPages}</span>
      <button aria-label="Next page" disabled={page >= pdf.numPages} onClick={() => setPage(page + 1)}><ChevronRight /></button>
      <button aria-label="Zoom out" disabled={zoom <= .75} onClick={() => setZoom(zoom - .25)}><Minus /></button>
      <button aria-label="Reset zoom" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
      <button aria-label="Zoom in" disabled={zoom >= 2} onClick={() => setZoom(zoom + .25)}><Plus /></button>
    </nav>}
    <section className="resume-document" aria-label="Resume document">
      {error ? <div className="resume-notice" role="alert">
        <p>{error}</p>
        {profile?.resume && <a href={profile.resume} target="_blank" rel="noreferrer">Open the resume link</a>}
      </div> : !pdf ? <p className="resume-notice" role="status">Loading PDF…</p> : <>
        {pageError && <p className="resume-notice" role="alert">{pageError}</p>}
        <canvas ref={canvas} role="img" aria-label={'Resume page ' + page} />
      </>}
    </section>
  </main>;
}
