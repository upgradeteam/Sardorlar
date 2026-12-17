// ===================== SOZLAMALAR =====================
// 1) Firebase sozlamasi. Firebase konsolidan nusxa oling (qo'llanmaga qarang).
//    null bo'lsa, sayt DEMO rejimida ishlaydi: ma'lumot faqat shu brauzerda saqlanadi.
// 2) Super admin emaili sahifada emas, firestore.rules faylida turadi (superEmail funksiyasi),
//    shunda u sahifa kodida ko'rinmaydi va tekshiruv Google serverida bo'ladi.
//    Bu kalitlar maxfiy emas: Firebase ularni brauzerga ochiq berishni nazarda tutgan.
//    Himoya firestore.rules qoidalarida.
export const FIREBASE = {
  apiKey: "AIzaSyANBim_K9-KLLM0ye-uIL6yfWd8b8UNiIs",
  authDomain: "sardorlar-aa0cf.firebaseapp.com",
  projectId: "sardorlar-aa0cf",
  storageBucket: "sardorlar-aa0cf.firebasestorage.app",
  messagingSenderId: "418255410990",
  appId: "1:418255410990:web:e4bf635ed327be1cd9ccbf"
};
// DEMO rejimiga qaytish uchun yuqoridagini o'chirib, shu qatorni yozing: export const FIREBASE = null;
// Faqat sinov uchun (kompyuterda Firebase emulyatori). Haqiqiy saytda false qoldiring.
export const EMULATOR = false;
