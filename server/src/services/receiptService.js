const fs = require("fs");
const os = require("os");
const path = require("path");

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const RECEIPT_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), "ams-receipts")
  : path.join(__dirname, "..", "..", "uploads", "receipts");

/**
 * Generates a formatted text receipt file on disk using Node's fs & path modules
 * so residents can download official maintenance payment receipts.
 */
async function generateBillReceiptFile(bill) {
  await fs.promises.mkdir(RECEIPT_DIR, { recursive: true });
  const safeBillNo = String(bill.billNumber).replace(/[^a-zA-Z0-9_-]/g, "_");
  const filePath = path.join(RECEIPT_DIR, `${safeBillNo}.txt`);

  const apartmentLabel = bill.apartment
    ? `${bill.apartment.block}-${bill.apartment.unitNumber}`
    : "N/A";
  const residentName = bill.resident?.name || "Resident";
  const breakdown = bill.breakdown || {};

  const lines = [
    "============================================================",
    "          SKYLINE RESIDENCY - APARTMENT MANAGEMENT",
    "                 MAINTENANCE BILL RECEIPT",
    "============================================================",
    `Bill Number     : ${bill.billNumber}`,
    `Billing Month   : ${bill.billingMonth}`,
    `Apartment Unit  : ${apartmentLabel}`,
    `Resident Name   : ${residentName}`,
    `Status          : ${bill.status.toUpperCase()}`,
    `Due Date        : ${new Date(bill.dueDate).toDateString()}`,
    "------------------------------------------------------------",
    `Maintenance Fee : INR ${(Number(breakdown.maintenanceFee) || 0).toFixed(2)}`,
    `Water Charge    : INR ${(Number(breakdown.waterCharge) || 0).toFixed(2)}`,
    `Parking Fee     : INR ${(Number(breakdown.parkingFee) || 0).toFixed(2)}`,
    `Late Fee        : INR ${(Number(breakdown.lateFee) || 0).toFixed(2)}`,
    "------------------------------------------------------------",
    `TOTAL AMOUNT    : INR ${Number(bill.amount).toFixed(2)}`,
    `Payment Method  : ${bill.paymentMethod ? bill.paymentMethod.toUpperCase() : "N/A"}`,
    `Transaction Ref : ${bill.transactionRef || "N/A"}`,
    `Paid At         : ${bill.paidAt ? new Date(bill.paidAt).toISOString() : "Unpaid"}`,
    "============================================================",
    `Generated At    : ${new Date().toISOString()}`,
    ""
  ];

  await fs.promises.writeFile(filePath, lines.join("\n"), "utf8");
  return { filePath, fileName: `${safeBillNo}-receipt.txt` };
}

module.exports = { generateBillReceiptFile, RECEIPT_DIR };
