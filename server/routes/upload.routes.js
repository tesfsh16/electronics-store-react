const express = require("express");
const multer = require("multer");
const cloudinary = require("../config/cloudinary");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

/*
  How image upload works:
  1. Admin picks a file in the browser
  2. Browser sends the file to our server (this route)
  3. Multer reads the file into memory (as a Buffer)
  4. We upload that buffer to Cloudinary
  5. Cloudinary returns a URL
  6. We send the URL back to the frontend
  7. Frontend puts the URL in the product image field
*/

// Multer with memory storage — file is held in RAM, not saved to disk
// Max file size: 5MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    // Only allow image files
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"), false);
    }
  },
});

// POST /api/upload
// Upload one image to Cloudinary (admin only)
router.post("/", protect, adminOnly, upload.single("image"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No image file provided" });
  }

  // Convert the file buffer to a base64 string so we can send it to Cloudinary
  const base64 = req.file.buffer.toString("base64");
  const dataUri = `data:${req.file.mimetype};base64,${base64}`;

  // Upload to Cloudinary — store in a folder called "electronics-store"
  const result = await cloudinary.uploader.upload(dataUri, {
    folder: "electronics-store",
    // Automatically resize large images to max 1200px wide
    transformation: [{ width: 1200, crop: "limit" }],
  });

  // Return the URL — the frontend will save this in the product form
  res.json({
    url: result.secure_url,
    publicId: result.public_id,
  });
});

// DELETE /api/upload/:publicId
// Delete an image from Cloudinary when a product is deleted (optional cleanup)
router.delete("/:publicId(*)", protect, adminOnly, async (req, res) => {
  const { publicId } = req.params;
  await cloudinary.uploader.destroy(publicId);
  res.json({ message: "Image deleted" });
});

module.exports = router;
