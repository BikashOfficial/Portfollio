import multer from 'multer';
import cloudinary from '../config/cloudinary.js';

const receivePdf = multer({ limits: { fileSize: 4 * 1024 * 1024 } }).single('resume');

export function resumeFile(req, res, next) {
  receivePdf(req, res, error => {
    if (!error) return next();
    const tooLarge = error.code === 'LIMIT_FILE_SIZE';
    res.status(tooLarge ? 413 : 400).json({
      message: tooLarge ? 'Choose a PDF up to 4 MB.' : 'Could not read the uploaded file.'
    });
  });
}

export async function uploadResume(req, res) {
  const file = req.file;
  if (!file || file.mimetype !== 'application/pdf' || file.buffer.toString('ascii', 0, 5) !== '%PDF-') {
    return res.status(400).json({ message: 'Choose a valid PDF file.' });
  }
  try {
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream({
        resource_type: 'image',
        folder: 'portfolio/resumes',
        allowed_formats: ['pdf']
      }, (error, asset) => {
        if (error) reject(error);
        else resolve(asset);
      }).end(file.buffer);
    });
    res.json({ url: result.secure_url });
  } catch (error) {
    console.error('Resume upload failed:', error.message);
    res.status(502).json({ message: 'Cloudinary could not upload the PDF. Check its configuration and try again.' });
  }
}
