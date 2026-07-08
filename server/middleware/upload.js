// ======================== UPLOAD MIDDLEWARE ========================
// Multer config for file uploads with automatic watermarking.
// Supports Cloudinary (if configured) or local file storage.

import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import applyWatermark from '../utils/watermark.js';
import logger from '../utils/logger.js';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer storage — stores in memory for watermark processing
const storage = multer.memoryStorage();

// File filter — only images
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'), false);
  }
};

// Multer instance
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
    files: 5, // Max 5 images per upload
  },
});

/**
 * Middleware to process uploaded images:
 * 1. Apply watermark
 * 2. Save locally (or upload to Cloudinary if configured)
 * 3. Attach URLs to req.imageUrls
 */
export async function processImages(req, res, next) {
  if (!req.files || req.files.length === 0) {
    req.imageUrls = [];
    return next();
  }

  try {
    const imageUrls = [];

    for (const file of req.files) {
      // Apply watermark
      const watermarkedBuffer = await applyWatermark(file.buffer);

      // Check if Cloudinary is configured
      if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
        // Upload to Cloudinary
        const { default: cloudinary } = await import('cloudinary');
        cloudinary.v2.config({
          cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
          api_key: process.env.CLOUDINARY_API_KEY,
          api_secret: process.env.CLOUDINARY_API_SECRET,
        });

        const result = await new Promise((resolve, reject) => {
          const stream = cloudinary.v2.uploader.upload_stream(
            { folder: 'merkato-store', resource_type: 'image' },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
          stream.end(watermarkedBuffer);
        });

        imageUrls.push(result.secure_url);
      } else {
        // Save locally
        const filename = `${uuidv4()}${path.extname(file.originalname)}`;
        const filepath = path.join(UPLOADS_DIR, filename);
        fs.writeFileSync(filepath, watermarkedBuffer);
        imageUrls.push(`/uploads/${filename}`);
      }
    }

    req.imageUrls = imageUrls;
    next();
  } catch (error) {
    logger.error('Image processing error:', error);
    next(error);
  }
}

export default { upload, processImages };
