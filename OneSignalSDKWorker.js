// OneSignal Service Worker: يعمل على نطاق الجذر "/" بشكل مستقل عن firebase-messaging-sw.js
// (Firebase مسجَّل على نطاق خاص: firebase-cloud-messaging-push-scope) فلا يحدث بينهما تعارض.
importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
