const crypto = require("crypto");
const db = require("../config/db");

// ---------------------------------------------------------------------------
// Razorpay setup.
// If keys exist in .env  -> LIVE mode: real Razorpay checkout.
// If keys are missing    -> MOCK mode: "Simulate payment" button for demos.
// This mirrors the FALLBACK / STRICT pattern: demo-ready today, production-ready
// the moment you paste your keys into .env and restart the backend.
// ---------------------------------------------------------------------------
const KEY_ID = process.env.RAZORPAY_KEY_ID;
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

let razorpay = null;
if (KEY_ID && KEY_SECRET) {
  const Razorpay = require("razorpay");
  razorpay = new Razorpay({ key_id: KEY_ID, key_secret: KEY_SECRET });
  console.log("💳 Razorpay: LIVE mode (keys found in .env)");
} else {
  console.log("💳 Razorpay: MOCK mode (no keys in .env - payments will be simulated)");
}

// GET /api/payments/config
// The frontend calls this on load to know which mode we're in and get the
// public key id. The SECRET is never sent to the browser.
exports.getConfig = (req, res) => {
  res.json({ mode: razorpay ? "live" : "mock", keyId: razorpay ? KEY_ID : null });
};

// POST /api/payments/create-order   { invoice_id }
// Step 1 of Razorpay flow: create an "order" on Razorpay's servers.
// The frontend then opens the checkout popup with this order id.
exports.createOrder = async (req, res) => {
  try {
    const { invoice_id } = req.body;
    if (!invoice_id) return res.status(400).json({ message: "invoice_id is required" });

    const [rows] = await db.query("SELECT * FROM invoices WHERE id = ?", [invoice_id]);
    if (rows.length === 0) return res.status(404).json({ message: "Invoice not found" });
    const invoice = rows[0];
    if (invoice.status === "Paid") return res.status(400).json({ message: "Invoice is already paid" });

    if (!razorpay) {
      // Mock mode: no real order - frontend will offer "Simulate payment"
      return res.json({ mode: "mock", invoiceId: invoice.id, amount: Number(invoice.amount) });
    }

    // Razorpay wants the amount in PAISE (smallest unit), so ₹650.50 -> 65050
    const order = await razorpay.orders.create({
      amount: Math.round(Number(invoice.amount) * 100),
      currency: "INR",
      receipt: `invoice_${invoice.id}`,
      notes: { invoice_id: String(invoice.id), description: invoice.description },
    });

    // Remember which Razorpay order belongs to this invoice - needed at verify time
    await db.query("UPDATE invoices SET razorpay_order_id = ? WHERE id = ?", [order.id, invoice.id]);

    res.json({
      mode: "live",
      keyId: KEY_ID,
      orderId: order.id,
      amount: order.amount,       // in paise
      currency: order.currency,
      invoiceId: invoice.id,
      description: invoice.description,
    });
  } catch (err) {
    console.error("createOrder:", err.message);
    res.status(500).json({ message: "Failed to create payment order", error: err.message });
  }
};

// POST /api/payments/verify
// Step 2: after the user pays in the popup, Razorpay hands the frontend three
// values. We recompute the signature server-side with our SECRET; if it matches,
// the payment is genuine. NEVER trust the frontend alone - anyone can call your
// API and claim "I paid".
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "razorpay_order_id, razorpay_payment_id and razorpay_signature are required" });
    }
    if (!razorpay) {
      return res.status(400).json({ message: "Razorpay is in mock mode - use /api/payments/mock-pay instead" });
    }

    const expected = crypto
      .createHmac("sha256", KEY_SECRET)
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");

    if (expected !== razorpay_signature) {
      return res.status(400).json({ message: "Payment verification failed - invalid signature" });
    }

    const [result] = await db.query(
      "UPDATE invoices SET status = 'Paid', razorpay_payment_id = ?, paid_at = NOW() WHERE razorpay_order_id = ?",
      [razorpay_payment_id, razorpay_order_id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "No invoice found for this order" });
    }
    res.json({ message: "Payment verified - invoice marked as paid" });
  } catch (err) {
    console.error("verifyPayment:", err.message);
    res.status(500).json({ message: "Failed to verify payment", error: err.message });
  }
};

// POST /api/payments/mock-pay   { invoice_id }
// Demo helper - ONLY works when Razorpay keys are absent, so it can never be
// abused to bypass real payments in production.
exports.mockPay = async (req, res) => {
  try {
    if (razorpay) {
      return res.status(400).json({ message: "Mock payment is disabled when Razorpay keys are configured" });
    }
    const { invoice_id } = req.body;
    if (!invoice_id) return res.status(400).json({ message: "invoice_id is required" });

    const fakePaymentId = "pay_mock_" + crypto.randomBytes(6).toString("hex");
    const [result] = await db.query(
      "UPDATE invoices SET status = 'Paid', razorpay_payment_id = ?, paid_at = NOW() WHERE id = ? AND status = 'Unpaid'",
      [fakePaymentId, invoice_id]
    );
    if (result.affectedRows === 0) {
      return res.status(400).json({ message: "Invoice not found or already paid" });
    }
    res.json({ message: "Mock payment recorded", paymentId: fakePaymentId });
  } catch (err) {
    console.error("mockPay:", err.message);
    res.status(500).json({ message: "Failed to record mock payment", error: err.message });
  }
};
