const crypto = require("crypto");
const MaintenanceBill = require("../models/MaintenanceBill");
const Apartment = require("../models/Apartment");
const { generateBillReceiptFile } = require("../services/receiptService");
const { appEvents } = require("../events/appEvents");
const logger = require("../utils/logger");

exports.getBills = async (req, res, next) => {
  try {
    const { status, billingMonth } = req.query;

    const bills = await MaintenanceBill.findAll({
      role: req.user.role,
      userId: req.user.userId,
      userApartmentId: req.user.apartment,
      status,
      billingMonth
    });

    const summary = bills.reduce(
      (acc, bill) => {
        if (bill.status === "paid") {
          acc.collectedAmount += Number(bill.amount);
          acc.paidCount += 1;
        } else {
          acc.pendingAmount += Number(bill.amount);
          acc.pendingCount += 1;
        }
        return acc;
      },
      { collectedAmount: 0, pendingAmount: 0, paidCount: 0, pendingCount: 0 }
    );

    res.json({ bills, summary });
  } catch (error) {
    next(error);
  }
};

exports.generateBills = async (req, res, next) => {
  try {
    const {
      billingMonth,
      dueDate,
      waterCharge = 350,
      parkingFee = 500,
      lateFee = 0,
      apartmentId
    } = req.body;

    let apartments = [];
    if (apartmentId) {
      const single = await Apartment.findById(apartmentId);
      if (single) apartments = [single];
    } else {
      apartments = await Apartment.findAll({ status: "occupied" });
    }

    if (apartments.length === 0) {
      const error = new Error("No eligible apartments found for billing");
      error.status = 404;
      return next(error);
    }

    const createdBills = [];
    const skippedUnits = [];

    for (const apt of apartments) {
      const existing = await MaintenanceBill.findByApartmentAndMonth(
        apt.id,
        billingMonth
      );

      if (existing) {
        skippedUnits.push(`${apt.block}-${apt.unitNumber}`);
        continue;
      }

      const maintenanceFee = Number(apt.monthlyMaintenance || 0);
      const water = Number(waterCharge);
      const parking = apt.parkingSlot ? Number(parkingFee) : 0;
      const late = Number(lateFee);
      const total = maintenanceFee + water + parking + late;

      const billNumber = `BILL-${billingMonth.replace("-", "")}-${apt.block}${apt.unitNumber}`;

      const bill = await MaintenanceBill.create({
        billNumber,
        apartmentId: apt.id,
        residentId: apt.resident?.resident_id || apt.resident_id || apt.resident?._id || apt.resident || null,
        billingMonth,
        breakdown: {
          maintenanceFee,
          waterCharge: water,
          parkingFee: parking,
          lateFee: late
        },
        amount: total,
        dueDate
      });

      createdBills.push(bill);
      appEvents.emit("bill:generated", { bill, actorId: req.user.userId });
    }

    logger.info("Monthly maintenance bills generated", {
      billingMonth,
      created: createdBills.length,
      skipped: skippedUnits.length
    });

    res.status(201).json({
      message: `Generated ${createdBills.length} bill(s)`,
      createdCount: createdBills.length,
      skippedUnits,
      bills: createdBills
    });
  } catch (error) {
    next(error);
  }
};

exports.payBill = async (req, res, next) => {
  try {
    const { paymentMethod = "upi" } = req.body;
    const bill = await MaintenanceBill.findById(req.params.id);

    if (!bill) {
      const error = new Error("Bill not found");
      error.status = 404;
      return next(error);
    }

    const residentId = bill.resident?._id || bill.resident;
    const apartmentId = bill.apartment?._id || bill.apartment;
    const isOwner =
      String(residentId) === String(req.user.userId) ||
      (req.user.apartment && String(apartmentId) === String(req.user.apartment));

    if (req.user.role !== "admin" && !isOwner) {
      const error = new Error("You can only pay bills for your own apartment");
      error.status = 403;
      return next(error);
    }

    if (bill.status === "paid") {
      const error = new Error("Bill is already paid");
      error.status = 400;
      return next(error);
    }

    const transactionRef = `TXN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const updated = await MaintenanceBill.markPaid(req.params.id, {
      paymentMethod,
      transactionRef
    });

    if (!updated) {
      const error = new Error("Bill is already paid");
      error.status = 400;
      return next(error);
    }

    res.json({ message: "Payment recorded successfully", bill: updated });
  } catch (error) {
    next(error);
  }
};

exports.downloadReceipt = async (req, res, next) => {
  try {
    const bill = await MaintenanceBill.findById(req.params.id);

    if (!bill) {
      const error = new Error("Bill not found");
      error.status = 404;
      return next(error);
    }

    const residentId = bill.resident?._id || bill.resident;
    const apartmentId = bill.apartment?._id || bill.apartment;
    const isOwner =
      String(residentId) === String(req.user.userId) ||
      (req.user.apartment && String(apartmentId) === String(req.user.apartment));

    if (req.user.role !== "admin" && !isOwner) {
      const error = new Error("You do not have permission to download this receipt");
      error.status = 403;
      return next(error);
    }

    const { filePath, fileName } = await generateBillReceiptFile(bill);
    res.download(filePath, fileName);
  } catch (error) {
    next(error);
  }
};
