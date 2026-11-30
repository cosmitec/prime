/* =====================================================
   firebase-messaging-sw.js
   يجب وضع هذا الملف في جذر الموقع (Root) بنفس الاسم تماماً
   مثال: https://example.com/firebase-messaging-sw.js
   ===================================================== */

// استيراد مكتبات Firebase (النسخة المتوافقة مع Service Worker)
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

// ===== 1) تهيئة Firebase =====
// ضع هنا نفس إعدادات مشروعك من: Project Settings > General > Your apps
firebase.initializeApp({
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
});

const messaging = firebase.messaging();

// ===== 2) معالجة الرسائل في الخلفية =====
// ملاحظة: إذا كانت الرسالة تحتوي على حقل "notification"،
// فإن المتصفح يعرضها تلقائياً ولا حاجة لعرضها يدوياً (لتفادي التكرار).
// هذا المعالج مخصص للرسائل من نوع data-only.
messaging.onBackgroundMessage((payload) => {
  console.log("[firebase-messaging-sw.js] رسالة في الخلفية:", payload);

  // إذا كانت الرسالة تحتوي على notification فلن نعرضها مرة ثانية
  if (payload.notification) return;

  const data = payload.data || {};

  const title = data.title || "إشعار جديد";
  const options = {
    body: data.body || "",
    icon: data.icon || "/icon-192.png",     // غيّر المسار حسب موقعك
    badge: data.badge || "/badge-72.png",   // غيّر المسار حسب موقعك
    image: data.image || undefined,
    dir: "rtl",
    lang: "ar",
    tag: data.tag || undefined,             // نفس الـ tag يستبدل الإشعار القديم
    requireInteraction: data.requireInteraction === "true",
    data: {
      url: data.url || data.click_action || "/"
    }
  };

  self.registration.showNotification(title, options);
});

// ===== 3) عند الضغط على الإشعار =====
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = new URL(
    (event.notification.data && event.notification.data.url) || "/",
    self.location.origin
  ).href;

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      // إذا كان الموقع مفتوحاً بالفعل، ركّز على التبويب وانتقل للرابط
      for (const client of windowClients) {
        if ("focus" in client) {
          if (client.url === targetUrl) return client.focus();
        }
      }
      for (const client of windowClients) {
        if ("navigate" in client && "focus" in client) {
          return client.navigate(targetUrl).then((c) => c && c.focus());
        }
      }
      // وإلا افتح تبويباً جديداً
      if (clients.openWindow) return clients.openWindow(targetUrl);
    })
  );
});

// ===== 4) تفعيل الـ Service Worker فوراً =====
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(clients.claim()));
