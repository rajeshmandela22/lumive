import { db } from "../config/database.js";

export async function listFeedback(req, res) {
  try {
    const productId = req.query.product_id ? Number(req.query.product_id) : null;
    const params = [];
    let where = "";
    if (productId && Number.isSafeInteger(productId) && productId > 0) { where = "WHERE f.product_id = ?"; params.push(productId); }
    const [rows] = await db.execute(`SELECT f.feedback_id, f.name, f.rating, f.message, f.product_id, f.created_at FROM feedback f ${where} ORDER BY f.created_at DESC LIMIT 200`, params);
    res.json({ success: true, data: rows });
  } catch (error) { console.error("List feedback:", error); res.status(500).json({ success:false, message:"Unable to load feedback." }); }
}

export async function createFeedback(req, res) {
  try {
    const rating = Number(req.body?.rating);
    const message = String(req.body?.message || "").trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !message || message.length > 3000) return res.status(400).json({ success:false, message:"Provide a rating from 1 to 5 and a message up to 3000 characters." });
    const userId = req.user?.user_id || null;
    let name = String(req.body?.name || "Customer").trim().slice(0,150) || "Customer";
    let email = String(req.body?.email || "").trim().slice(0,255);
    if (userId) {
      const [users] = await db.execute("SELECT full_name,email FROM users WHERE user_id=? LIMIT 1", [userId]);
      if (users[0]) { name = users[0].full_name || name; email = users[0].email || email; }
    }
    if (!email) email = "not-provided@example.invalid";
    const productId = req.body?.product_id == null ? null : Number(req.body.product_id);
    if (productId !== null && (!Number.isSafeInteger(productId) || productId <= 0)) return res.status(400).json({ success:false, message:"Invalid product_id." });
    await db.execute("INSERT INTO feedback (user_id,name,email,subject,message,rating,product_id) VALUES (?,?,?,?,?,?,?)", [userId,name,email,"Product review",message,rating,productId]);
    res.status(201).json({ success:true, message:"Feedback submitted successfully." });
  } catch (error) { console.error("Create feedback:", error); res.status(500).json({ success:false, message:"Unable to submit feedback." }); }
}

export async function createContactMessage(req,res) {
  try {
    const name=String(req.body?.name||"").trim(), email=String(req.body?.email||"").trim(), subject=String(req.body?.subject||"").trim(), message=String(req.body?.message||"").trim();
    if (!name || name.length>150 || !/^\S+@\S+\.\S+$/.test(email) || email.length>255 || !message || message.length>5000) return res.status(400).json({success:false,message:"Enter a valid name, email and message."});
    await db.execute("INSERT INTO contact_messages (name,email,subject,message) VALUES (?,?,?,?)",[name,email,subject.slice(0,200),message]);
    res.status(201).json({success:true,message:"Your message has been received."});
  } catch(error) { console.error("Contact message:",error); res.status(500).json({success:false,message:"Unable to submit your message."}); }
}
