const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');

const app = express();
const port = 3000;

// Set up Multer for handling file uploads (in memory for processing)
const storage = multer.memoryStorage();
const upload = multer({ 
    storage: storage,
    limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit as per UI
});

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// API Endpoint for image compression
app.post('/compress', upload.array('images', 20), async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).send('No files uploaded.');
        }

        const quality = parseInt(req.body.quality) || 85;
        const format = req.body.format || 'original';
        const maxWidth = req.body.maxWidth ? parseInt(req.body.maxWidth) : null;
        const maxHeight = req.body.maxHeight ? parseInt(req.body.maxHeight) : null;

        const processedImages = [];

        for (const file of req.files) {
            let sharpInstance = sharp(file.buffer);
            
            // Resize if dimensions are provided
            if (maxWidth || maxHeight) {
                sharpInstance = sharpInstance.resize({
                    width: maxWidth,
                    height: maxHeight,
                    fit: 'inside',
                    withoutEnlargement: true
                });
            }

            // Determine output format
            let outFormat = format;
            if (format === 'original' || format === 'Keep Original') {
                if (file.mimetype === 'image/jpeg') outFormat = 'jpeg';
                else if (file.mimetype === 'image/png') outFormat = 'png';
                else if (file.mimetype === 'image/webp') outFormat = 'webp';
                else outFormat = 'jpeg'; // Default fallback
            }

            // Apply format and quality
            if (outFormat === 'jpeg' || outFormat === 'jpg') {
                sharpInstance = sharpInstance.jpeg({ quality: quality });
            } else if (outFormat === 'png') {
                sharpInstance = sharpInstance.png({ quality: quality }); 
            } else if (outFormat === 'webp') {
                sharpInstance = sharpInstance.webp({ quality: quality });
            } else {
                sharpInstance = sharpInstance.toFormat(outFormat, { quality: quality });
            }

            const buffer = await sharpInstance.toBuffer();
            
            // For simplicity and to avoid file system overhead, we send back base64 data
            processedImages.push({
                originalName: file.originalname,
                mimetype: `image/${outFormat}`,
                size: buffer.length,
                data: buffer.toString('base64')
            });
        }

        res.json({ success: true, images: processedImages });

    } catch (error) {
        console.error('Error processing images:', error);
        res.status(500).json({ success: false, error: 'Failed to process images' });
    }
});

app.listen(port, () => {
    console.log(`OptiPress server running at http://localhost:${port}`);
});
