/* =====================================================
   functions/index.js — إرسال إشعارات FCM لطلاب Prime Academy
   - تبليغ جديد (notices)      → كل الطلاب ذوي الاشتراك الساري
   - رسالة الدكتور (msgs)      → طلاب المجموعة فقط
   يتطلب خطة Blaze. النشر: firebase deploy --only functions
   package.json: "engines": {"node": "20"}, "dependencies": {"firebase-admin": "^12.0.0", "firebase-functions": "^5.0.0"}
   ===================================================== */
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");

initializeApp();
const db = getFirestore();
const DEAD = new Set(["messaging/registration-token-not-registered", "messaging/invalid-registration-token"]);

async function send(docs, title, body, tag) {
  const tokens = docs.map((d) => d.id);
  for (let i = 0; i < tokens.length; i += 500) {
    const chunk = tokens.slice(i, i + 500);
    const res = await getMessaging().sendEachForMulticast({
      tokens: chunk,
      data: { title, body: body.slice(0, 300), tag, url: "./" },   // data-only ليعالجها firebase-messaging-sw.js
      webpush: { headers: { Urgency: "high" } },
    });
    // حذف الرموز غير الصالحة تلقائياً
    await Promise.all(res.responses.map((r, j) =>
      !r.success && r.error && DEAD.has(r.error.code) ? db.doc("fcmTokens/" + chunk[j]).delete() : null));
  }
}

exports.notifyNotice = onDocumentCreated("notices/{id}", async (event) => {
  const n = event.data.data();
  const snap = await db.collection("fcmTokens").where("exp", ">", Date.now()).get();
  await send(snap.docs, "تبليغ من الدكتور", n.x || "", "notice-" + event.params.id);
});

exports.notifyMessage = onDocumentCreated("msgs/{id}", async (event) => {
  const m = event.data.data();
  if (m.r !== "d") return;   // رسائل الدكتور فقط
  const [snap, g] = await Promise.all([
    db.collection("fcmTokens").where("g", "==", m.g).get(),
    db.doc("groups/" + m.g).get(),
  ]);
  const live = snap.docs.filter((d) => (d.data().exp || 0) > Date.now());
  await send(live, "رسالة جديدة" + (g.exists ? " — " + g.data().name : ""), m.x || "", "msg-" + event.params.id);
});
