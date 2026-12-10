const fs = require("fs");
const path = require("path");
const winston = require("winston");

const { combine, timestamp, errors, json, colorize, printf } = winston.format;

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const LOG_DIR = path.join(__dirname, "..", "..", "logs");

const consoleFormat = combine(
  colorize(),
  timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  printf(({ timestamp, level, message, stack, ...meta }) => {
    const metaText = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
    return `${timestamp} ${level}: ${message}${metaText}${stack ? `\n${stack}` : ""}`;
  })
);

const fileFormat = combine(timestamp(), errors({ stack: true }), json());

const transports = [new winston.transports.Console({ format: consoleFormat })];

if (!IS_SERVERLESS) {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    transports.push(
      new winston.transports.File({
        filename: path.join(LOG_DIR, "error.log"),
        level: "error",
        format: fileFormat
      }),
      new winston.transports.File({
        filename: path.join(LOG_DIR, "combined.log"),
        format: fileFormat
      })
    );
  } catch {
    // Fallback to console-only logging if filesystem is read-only
  }
}

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  transports
});

module.exports = logger;
