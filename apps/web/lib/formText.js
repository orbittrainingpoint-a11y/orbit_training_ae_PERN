// Lead form wording; Arabic on /ar pages, so the forms there match the page language.
const TEXT = {
  en: {
    dir: 'ltr',
    name: 'Full name', namePh: 'Full name', modalNamePh: 'Type Your Name',
    email: 'Email address', emailPh: 'Email (optional)', modalEmailPh: 'Email Address',
    phone: 'WhatsApp number', modalPhone: 'Mobile number',
    course: 'Course name', coursePh: 'Course Name',
    date: 'Preferred Demo Date', dateAria: 'Preferred demo date',
    sending: 'Sending…', close: 'Close',
    error: 'Something went wrong — please try again or WhatsApp us directly.',
    fillDetails: 'Fill Your Details to',
    subheading: 'No cost. No obligation. Just real answers.',
  },
  ar: {
    dir: 'rtl',
    name: 'الاسم الكامل', namePh: 'الاسم الكامل', modalNamePh: 'اكتب اسمك',
    email: 'البريد الإلكتروني', emailPh: 'البريد الإلكتروني (اختياري)', modalEmailPh: 'البريد الإلكتروني',
    phone: 'رقم واتساب', modalPhone: 'رقم الجوال',
    course: 'اسم الدورة', coursePh: 'اسم الدورة',
    date: 'الموعد المفضل للجلسة التجريبية', dateAria: 'الموعد المفضل للجلسة التجريبية',
    sending: 'جارٍ الإرسال…', close: 'إغلاق',
    error: 'حدث خطأ، يرجى المحاولة مرة أخرى أو التواصل معنا عبر واتساب مباشرة.',
    fillDetails: 'أدخل بياناتك لـ',
    subheading: 'بدون أي تكلفة أو التزام، فقط إجابات واضحة.',
  },
};

export const isArabicPath = (pathname) => /^\/ar(\/|$)/.test(pathname || '');
export const formText = (pathname) => TEXT[isArabicPath(pathname) ? 'ar' : 'en'];
