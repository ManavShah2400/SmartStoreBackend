// expenseIdGenerator.js
const Counter = require("../Models/Counter");

async function generateExpenseId() {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, "0");

  // Always increment same key "invoice"
  const counter = await Counter.findOneAndUpdate(
    { key: "Invoice" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  const sequence = String(counter.seq).padStart(4, "0");

  return `EXP-${year}-${month}-${sequence}`;
}

module.exports = generateExpenseId;
