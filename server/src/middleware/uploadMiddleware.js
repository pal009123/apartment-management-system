const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const UPLOAD_ROOT = IS_SERVERLESS
  ? path.join(os.tmpdir(), "ams-uploads")
  : path.join(__dirname, "..", "..", "uploads");
const COMPLAINT_UPLOAD_DIR = path.join(UPLOAD_ROOT, "complaints");
const NOTICE_UPLOAD_DIR = path.join(UPLOAD_ROOT, "announcements");

fs.mkdirSync(COMPLAINT_UPLOAD_DIR, { recursive: true });
fs.mkdirSync(NOTICE_UPLOAD_DIR, { recursive: true });

const ALLOWED_EXTENSIONS = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "application/pdf": ".pdf"
};

function createDiskStorage(targetDir) {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      fs.mkdirSync(targetDir, { recursive: true });
      cb(null, targetDir);
    },
    filename: (req, file, cb) => {
      const uniqueId = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
      cb(null, uniqueId + ALLOWED_EXTENSIONS[file.mimetype]);
    }
  });
}

function fileFilter(allowPdf = false) {
  return (req, file, cb) => {
    const ext = ALLOWED_EXTENSIONS[file.mimetype];
    if (!ext || (!allowPdf && file.mimetype === "application/pdf")) {
      const error = new Error(
        allowPdf
          ? "Only PNG, JPEG, WebP, GIF, or PDF files are allowed"
          : "Only PNG, JPEG, WebP, or GIF images are allowed"
      );
      error.status = 400;
      return cb(error);
    }
    cb(null, true);
  };
}

const uploadComplaintAttachments = multer({
  storage: createDiskStorage(COMPLAINT_UPLOAD_DIR),
  fileFilter: fileFilter(true),
  limits: {
    fileSize: 4 * 1024 * 1024,
    files: 4
  }
}).array("attachments", 4);

const uploadNoticeAttachment = multer({
  storage: createDiskStorage(NOTICE_UPLOAD_DIR),
  fileFilter: fileFilter(true),
  limits: {
    fileSize: 4 * 1024 * 1024,
    files: 1
  }
}).single("attachment");

module.exports = {
  UPLOAD_ROOT,
  COMPLAINT_UPLOAD_DIR,
  NOTICE_UPLOAD_DIR,
  uploadComplaintAttachments,
  uploadNoticeAttachment
};
