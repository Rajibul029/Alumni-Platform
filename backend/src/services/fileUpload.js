import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { BadRequestError } from '../utils/errors.js';

// Get the current module's directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

/**
 * Handles file uploads to the server
 * @param {Object} file - The file object from multer or similar
 * @param {string} [subfolder=''] - Optional subfolder within uploads directory
 * @returns {Promise<string>} - Path to the uploaded file
 */
export const uploadFile = async (file, subfolder = '') => {
  if (!file) {
    throw new BadRequestError('No file provided');
  }

  // Create subfolder if it doesn't exist
  const targetDir = path.join(uploadDir, subfolder);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  // Generate unique filename
  const fileExt = path.extname(file.originalname).toLowerCase();
  const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${fileExt}`;
  const filepath = path.join(targetDir, filename);
  const relativePath = path.join('uploads', subfolder, filename).replace(/\\/g, '/');

  // Move file to uploads directory
  try {
    await fs.promises.writeFile(filepath, file.buffer);
    return relativePath;
  } catch (error) {
    console.error('Error saving file:', error);
    throw new Error('Failed to save file');
  }
};

/**
 * Deletes a file from the server
 * @param {string} filepath - Relative path to the file
 * @returns {Promise<boolean>} - True if file was deleted, false if it didn't exist
 */
export const deleteFile = async (filepath) => {
  if (!filepath) return false;
  
  const absolutePath = path.join(__dirname, '../..', filepath);
  
  try {
    await fs.promises.access(absolutePath, fs.constants.F_OK);
    await fs.promises.unlink(absolutePath);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') {
      return false; // File doesn't exist
    }
    console.error('Error deleting file:', error);
    throw new Error('Failed to delete file');
  }
};

/**
 * Gets the public URL for a file
 * @param {string} filepath - Relative path to the file
 * @returns {string} - Public URL to access the file
 */
export const getFileUrl = (filepath) => {
  if (!filepath) return null;
  return `/${filepath.replace(/\\/g, '/')}`;
};
