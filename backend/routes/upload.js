const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const pdfProcessor = require('../services/pdfProcessor');

const router = express.Router();

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (path.extname(file.originalname).toLowerCase() === '.pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Upload PDF endpoint
router.post('/', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const fileName = req.file.originalname;

    console.log(`Received PDF upload: ${fileName}`);

    // Process the PDF
    const result = await pdfProcessor.processPDF(filePath, fileName);

    // Optionally delete the uploaded file after processing
    await fs.unlink(filePath);

    res.json({
      message: 'PDF processed successfully',
      ...result
    });
  } catch (error) {
    console.error('Error in upload route:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
