const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", "..", ".env") });

const bcrypt = require("bcryptjs");
const { connectDB, getPool, query } = require("../config/db");
const logger = require("./logger");

async function seedDatabase() {
  await connectDB();

  const countRes = await query("SELECT COUNT(*)::int AS count FROM public.users");
  if (countRes.rows[0].count > 0) {
    logger.info("Supabase database already contains users; skipping seed.");
    await getPool().end();
    return;
  }

  const passwordHash = await bcrypt.hash("Skyline@123", 10);

  const client = await getPool().connect();
  try {
    await client.query("BEGIN");

    const usersRes = await client.query(
      `INSERT INTO public.users (name, email, phone, password, role, residency_type)
       VALUES
         ('Meera Nair', 'admin@skyline.com', '+91 98450 10001', $1, 'admin', 'none'),
         ('Ramesh Verma', 'staff@skyline.com', '+91 98450 10002', $1, 'staff', 'none'),
         ('Aarav Patel', 'aarav@skyline.com', '+91 98450 10003', $1, 'resident', 'owner'),
         ('Priya Kapoor', 'priya@skyline.com', '+91 98450 10004', $1, 'resident', 'tenant')
       RETURNING id, email`,
      [passwordHash]
    );

    const userByEmail = Object.fromEntries(usersRes.rows.map((u) => [u.email, u.id]));
    const adminId = userByEmail["admin@skyline.com"];
    const staffId = userByEmail["staff@skyline.com"];
    const resident1Id = userByEmail["aarav@skyline.com"];
    const resident2Id = userByEmail["priya@skyline.com"];

    const aptRes = await client.query(
      `INSERT INTO public.apartments
         (unit_number, block, floor, bhk_type, area_sq_ft, monthly_maintenance, status, parking_slot, resident_id)
       VALUES
         ('101', 'A', 1, '3BHK', 1650, 4200, 'occupied', 'P-A101', $1),
         ('102', 'A', 1, '2BHK', 1200, 3200, 'occupied', 'P-A102', $2),
         ('201', 'B', 2, '3BHK', 1700, 4300, 'vacant', 'P-B201', NULL),
         ('202', 'B', 2, '2BHK', 1180, 3100, 'maintenance', 'P-B202', NULL)
       RETURNING id, block, unit_number`,
      [resident1Id, resident2Id]
    );

    const aptByCode = Object.fromEntries(
      aptRes.rows.map((a) => [`${a.block}-${a.unit_number}`, a.id])
    );
    const aptA101Id = aptByCode["A-101"];
    const aptA102Id = aptByCode["A-102"];

    await client.query("UPDATE public.users SET apartment_id = $1 WHERE id = $2", [aptA101Id, resident1Id]);
    await client.query("UPDATE public.users SET apartment_id = $1 WHERE id = $2", [aptA102Id, resident2Id]);

    await client.query(
      `INSERT INTO public.complaints (title, description, category, priority, status, apartment_id, created_by, assigned_to)
       VALUES
         ('Kitchen sink pipe leakage', 'Water dripping slowly under the kitchen sink trap since morning.', 'plumbing', 'high', 'in_progress', $1, $2, $3),
         ('Block A corridor light flickering', 'First floor lobby LED tube light flickers intermittently at night.', 'electrical', 'medium', 'open', $4, $5, NULL)`,
      [aptA101Id, resident1Id, staffId, aptA102Id, resident2Id]
    );

    await client.query(
      `INSERT INTO public.maintenance_bills
         (bill_number, apartment_id, resident_id, billing_month, breakdown, amount, due_date, status, paid_at, payment_method, transaction_ref)
       VALUES
         ('BILL-202612-A101', $1, $2, '2026-12', '{"maintenanceFee":4200,"waterCharge":350,"parkingFee":500,"lateFee":0}'::jsonb, 5050, '2026-12-20T00:00:00Z', 'pending', NULL, '', ''),
         ('BILL-202611-A101', $1, $2, '2026-11', '{"maintenanceFee":4200,"waterCharge":350,"parkingFee":500,"lateFee":0}'::jsonb, 5050, '2026-11-20T00:00:00Z', 'paid', '2026-11-15T10:00:00Z', 'upi', 'TXN-SEED1101'),
         ('BILL-202612-A102', $3, $4, '2026-12', '{"maintenanceFee":3200,"waterCharge":350,"parkingFee":500,"lateFee":0}'::jsonb, 4050, '2026-12-20T00:00:00Z', 'pending', NULL, '', '')`,
      [aptA101Id, resident1Id, aptA102Id, resident2Id]
    );

    await client.query(
      `INSERT INTO public.visitors (visitor_name, phone, purpose, vehicle_number, apartment_id, resident_id, pass_code, status, check_in_time, logged_by)
       VALUES
         ('Rohan Desai', '+91 99001 44556', 'guest', 'KA01MG4421', $1, $2, 'GATE-A101XY', 'expected', NULL, $2),
         ('BlueDart Courier', '+91 99001 88776', 'delivery', '', $3, $4, 'GATE-DEL202', 'checked_in', now(), $5)`,
      [aptA101Id, resident1Id, aptA102Id, resident2Id, staffId]
    );

    await client.query(
      `INSERT INTO public.announcements (title, content, category, pinned, created_by)
       VALUES
         ('Overhead Water Tank Cleaning Schedule', 'Overhead tank sanitization for Block A & B will take place this Sunday from 10:00 AM to 1:00 PM. Please store water in advance.', 'maintenance', true, $1),
         ('Annual Winter Community Potluck', 'Join neighbors at the Clubhouse Lawn on December 20th at 6:30 PM for music, dinner, and kids activities.', 'event', false, $1)`,
      [adminId]
    );

    await client.query(
      `INSERT INTO public.amenity_bookings (amenity, apartment_id, booked_by, booking_date, time_slot, status, notes)
       VALUES
         ('clubhouse', $1, $2, '2026-12-15', '18:00 - 20:00', 'confirmed', 'Family birthday gathering')`,
      [aptA101Id, resident1Id]
    );

    await client.query("COMMIT");
    logger.info("Supabase seed completed successfully (Admin, Staff, 2 Residents, 4 Units)");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await getPool().end();
  }
}

seedDatabase().catch((err) => {
  logger.error("Seed failed", { error: err.message });
  process.exit(1);
});
