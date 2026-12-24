export type BookingPageLang = 'ar' | 'en';

export type BookingStepId =
  | 'apartment'
  | 'calendar'
  | 'details'
  | 'processing'
  | 'pending'
  | 'receipt';

export interface ReceiptData {
  reference: string;
  apartmentName: string;
  apartmentNumber: number;
  categoryLabel: string;
  checkInIso: string;
  checkOutIso: string;
  nights: number;
  nightlyPrice: number;
  totalPrice: number;
  guestName: string;
  guestPhone: string;
  guestIdNumber: string;
  guestsCount: number;
  arrivalTime: string;
  notes: string;
  createdAtLabel: string;
}

export interface BookingPageDictionary {
  dir: 'rtl' | 'ltr';
  currency: string;
  perNight: string;
  kicker: string;
  pageTitle: string;
  steps: { id: 'apartment' | 'calendar' | 'details' | 'receipt'; label: string }[];
  months: string[];
  weekdays: string[];
  arrivalTimes: string[];
  step1: {
    title: string;
    subtitle: string;
  };
  step2: {
    title: string;
    subtitle: string;
    changeAptCta: string;
    yearLabel: string;
    monthLabel: string;
    legendAvailable: string;
    legendBooked: string;
    legendSelected: string;
    hintPickCheckIn: string;
    hintPickCheckOut: string;
    hintRangeBlocked: string;
    hintReady: string;
    checkInLabel: string;
    checkOutLabel: string;
    nightsLabel: string;
    totalLabel: string;
    notSelected: string;
    previewNote: string;
    backCta: string;
    confirmCta: string;
    clearDatesCta: string;
  };
  step3: {
    title: string;
    subtitle: string;
    summaryTitle: string;
    fields: {
      fullName: string;
      fullNamePlaceholder: string;
      phone: string;
      phonePlaceholder: string;
      idNumber: string;
      idNumberPlaceholder: string;
      guests: string;
      arrivalTime: string;
      notes: string;
      notesPlaceholder: string;
    };
    errors: {
      fullName: string;
      phone: string;
      idNumber: string;
    };
    maxGuestsHint: (max: number) => string;
    backCta: string;
    submitCta: string;
    rateLine: string;
    nightsCount: (n: number) => string;
    totalLabel: string;
  };
  step4: {
    title: string;
    subtitle: string;
  };
  step5: {
    kicker: string;
    title: string;
    subtitle: string;
    refLabel: string;
    statusLabel: string;
    continueCta: string;
  };
  step6: {
    kicker: string;
    title: string;
    subtitle: string;
    receiptTitle: string;
    receiptStatus: string;
    propertyName: string;
    propertyAddress: string;
    labels: {
      reference: string;
      apartment: string;
      guestName: string;
      phone: string;
      idNumber: string;
      checkIn: string;
      checkOut: string;
      nights: string;
      guests: string;
      arrivalTime: string;
      total: string;
      issuedAt: string;
    };
    whatsappCta: string;
    downloadReceiptCta: string;
    shareReceiptCta: string;
    copyDetailsCta: string;
    copiedNotice: string;
    downloadedNotice: string;
    attachHint: string;
    newBookingCta: string;
    whatsappMessage: (r: ReceiptData) => string;
  };
}

/** Deterministic realistic booked day ranges per apartment, year, and month. */
export function isApartmentDateBooked(
  aptNumber: number,
  year: number,
  monthZeroIndexed: number,
  day: number
): boolean {
  const daysInMonth = new Date(year, monthZeroIndexed + 1, 0).getDate();
  if (day < 1 || day > daysInMonth) return false;

  const seed = aptNumber * 17 + monthZeroIndexed * 7 + (year % 5) * 11;
  const block1Start = ((seed * 3) % Math.max(10, daysInMonth - 6)) + 3;
  const block1Len = 2 + (seed % 2);

  const block2Start = ((seed * 5 + 11) % Math.max(10, daysInMonth - 5)) + 2;
  const block2Len = 2 + ((seed + aptNumber) % 2);

  const inBlock1 = day >= block1Start && day < block1Start + block1Len;
  const inBlock2 =
    Math.abs(block2Start - block1Start) > 4 &&
    day >= block2Start &&
    day < block2Start + block2Len;

  // Keep a small occasional third block for higher-demand apartments
  const hasBlock3 = aptNumber % 3 === 0 || monthZeroIndexed % 4 === 1;
  const block3Start = ((seed * 7 + 19) % Math.max(10, daysInMonth - 4)) + 2;
  const inBlock3 =
    hasBlock3 &&
    Math.abs(block3Start - block1Start) > 3 &&
    Math.abs(block3Start - block2Start) > 3 &&
    day >= block3Start &&
    day < block3Start + 2;

  return inBlock1 || inBlock2 || inBlock3;
}

export function formatIsoDate(year: number, monthZeroIndexed: number, day: number): string {
  const m = String(monthZeroIndexed + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date | null {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function diffDaysIso(startIso: string, endIso: string): number {
  const a = parseIsoDate(startIso);
  const b = parseIsoDate(endIso);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function hasBookedDayInRange(
  aptNumber: number,
  startIso: string,
  endIso: string
): boolean {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  if (!start || !end || end <= start) return true;
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  while (cursor < end) {
    if (
      isApartmentDateBooked(
        aptNumber,
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate()
      )
    ) {
      return true;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return false;
}

export function generateBookingReference(year: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `BRM-${year}-${suffix}`;
}

export const BOOKING_PAGE_CONTENT: Record<BookingPageLang, BookingPageDictionary> = {
  ar: {
    dir: 'rtl',
    currency: 'ر.س',
    perNight: 'ليلة',
    kicker: 'برام للشقق الفندقية · جدة',
    pageTitle: 'حجز شقة فندقية',
    steps: [
      { id: 'apartment', label: 'اختيار الشقة' },
      { id: 'calendar', label: 'تقويم التوفر' },
      { id: 'details', label: 'بيانات المستأجر' },
      { id: 'receipt', label: 'الإيصال والدفع' },
    ],
    months: [
      'يناير',
      'فبراير',
      'مارس',
      'أبريل',
      'مايو',
      'يونيو',
      'يوليو',
      'أغسطس',
      'سبتمبر',
      'أكتوبر',
      'نوفمبر',
      'ديسمبر',
    ],
    weekdays: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    arrivalTimes: [
      '٢:٠٠ عصراً',
      '٣:٠٠ عصراً',
      '٤:٠٠ عصراً',
      'مساءً (بعد ٦:٠٠)',
      'وصول متأخر (بعد ١٠:٠٠)',
    ],
    step1: {
      title: 'اختر رقم الشقة المناسبة',
      subtitle: 'اضغط على صورة أو رقم الشقة للانتقال مباشرة إلى تقويم الأيام المتاحة.',
    },
    step2: {
      title: 'تقويم توفر الشقة',
      subtitle: 'اختر السنة والشهر، ثم اضغط على يوم الدخول ويوم المغادرة من الأيام المتاحة باللون الأخضر.',
      changeAptCta: 'تغيير الشقة',
      yearLabel: 'السنة',
      monthLabel: 'الشهر',
      legendAvailable: 'متاح',
      legendBooked: 'محجوز',
      legendSelected: 'اختيارك',
      hintPickCheckIn: 'اضغط على يوم أخضر متاح لتحديد تاريخ الدخول.',
      hintPickCheckOut: 'الآن اضغط على يوم أخضر بعده لتحديد تاريخ المغادرة.',
      hintRangeBlocked: 'توجد أيام محجوزة ضمن الفترة المختارة؛ يرجى اختيار فترة متصلة متاحة.',
      hintReady: 'تم تحديد الفترة بنجاح. اضغط «موافق» لإدخال بيانات المستأجر.',
      checkInLabel: 'تاريخ الدخول',
      checkOutLabel: 'تاريخ المغادرة',
      nightsLabel: 'عدد الليالي',
      totalLabel: 'الإجمالي التقديري',
      notSelected: 'غير محدد',
      previewNote: 'حالة التوفر الظاهرة استرشادية لحين التأكيد النهائي عبر موظف الاستقبال في واتساب.',
      backCta: 'رجوع للشقق',
      confirmCta: 'موافق',
      clearDatesCta: 'مسح التحديد',
    },
    step3: {
      title: 'بيانات المستأجر',
      subtitle: 'أكمل البيانات الأساسية لإصدار طلب الحجز وإيصال المراجعة قبل إتمام الدفع.',
      summaryTitle: 'ملخص اختيارك',
      fields: {
        fullName: 'الاسم الكامل',
        fullNamePlaceholder: 'الاسم الثلاثي كما في الهوية',
        phone: 'رقم الجوال',
        phonePlaceholder: '05xxxxxxxx',
        idNumber: 'رقم الهوية الوطنية أو الإقامة',
        idNumberPlaceholder: 'أدخل رقم الهوية أو الإقامة',
        guests: 'عدد الضيوف',
        arrivalTime: 'وقت الوصول المتوقع',
        notes: 'ملاحظات إضافية (اختياري)',
        notesPlaceholder: 'مثال: طلب سرير أطفال أو وصول متأخر...',
      },
      errors: {
        fullName: 'يرجى كتابة الاسم الكامل للمستأجر.',
        phone: 'يرجى إدخال رقم جوال صحيح (8 أرقام على الأقل).',
        idNumber: 'يرجى إدخال رقم الهوية أو الإقامة بشكل صحيح.',
      },
      maxGuestsHint: (max) => `السعة القصوى لهذه الشقة: ${max} ضيوف`,
      backCta: 'رجوع للتقويم',
      submitCta: 'إتمام الدفع',
      rateLine: 'سعر الليلة التقديري',
      nightsCount: (n) => (n === 1 ? 'ليلة واحدة' : n === 2 ? 'ليلتان' : `${n} ليالٍ`),
      totalLabel: 'الإجمالي التقديري',
    },
    step4: {
      title: 'يرجى الانتظار',
      subtitle: 'جاري تثبيت طلب الحجز وتجهيز إيصال المراجعة الخاص بك...',
    },
    step5: {
      kicker: 'الخطوة الأخيرة',
      title: 'تم إتمام الحجز وتبقى الدفع',
      subtitle:
        'تم تسجيل طلبك وإصدار رقم مرجع خاص بك. اضغط «مواصلة» لعرض صورة الإيصال والتواصل عبر واتساب لإتمام الدفع وتأكيد الإقامة.',
      refLabel: 'رقم مرجع الحجز',
      statusLabel: 'بانتظار الدفع',
      continueCta: 'مواصلة',
    },
    step6: {
      kicker: 'إيصال طلب الحجز',
      title: 'أرسل الإيصال عبر واتساب لإتمام الدفع',
      subtitle:
        'تم تجهيز صورة الإيصال بجميع بيانات حجزك. حمّل أو شارك صورة الإيصال ثم افتح محادثة واتساب مع الاستقبال لإتمام الدفع وتأكيد الموعد.',
      receiptTitle: 'إيصال طلب حجز فندقي',
      receiptStatus: 'بانتظار الدفع',
      propertyName: 'برام للشقق الفندقية',
      propertyAddress: 'طريق الأمير متعب بن عبدالعزيز، حي الصفا، جدة',
      labels: {
        reference: 'رقم المرجع',
        apartment: 'رقم الشقة',
        guestName: 'اسم المستأجر',
        phone: 'رقم الجوال',
        idNumber: 'رقم الهوية / الإقامة',
        checkIn: 'تاريخ الدخول',
        checkOut: 'تاريخ المغادرة',
        nights: 'عدد الليالي',
        guests: 'عدد الضيوف',
        arrivalTime: 'وقت الوصول',
        total: 'الإجمالي التقديري',
        issuedAt: 'تاريخ الإصدار',
      },
      whatsappCta: 'تواصل واتساب لإتمام الدفع',
      downloadReceiptCta: 'تحميل صورة الإيصال',
      shareReceiptCta: 'مشاركة الإيصال مباشرة',
      copyDetailsCta: 'نسخ تفاصيل الحجز',
      copiedNotice: 'تم نسخ تفاصيل الحجز بنجاح',
      downloadedNotice: 'تم تحميل صورة الإيصال بنجاح',
      attachHint:
        'عند فتح واتساب ستظهر جميع بيانات حجزك مكتوبة جاهزة — أرفق صورة الإيصال المحمّلة لإتمام الدفع وتأكيد الحجز.',
      newBookingCta: 'حجز شقة أخرى',
      whatsappMessage: (r) =>
        [
          'السلام عليكم، أود إتمام الدفع وتأكيد حجز في برام للشقق الفندقية.',
          `رقم المرجع: ${r.reference}`,
          `الشقة: ${r.apartmentName} (${r.categoryLabel})`,
          `اسم المستأجر: ${r.guestName}`,
          `رقم الجوال: ${r.guestPhone}`,
          `رقم الهوية / الإقامة: ${r.guestIdNumber}`,
          `الدخول: ${r.checkInIso}`,
          `المغادرة: ${r.checkOutIso}`,
          `عدد الليالي: ${r.nights}`,
          `عدد الضيوف: ${r.guestsCount}`,
          `وقت الوصول المتوقع: ${r.arrivalTime}`,
          `الإجمالي التقديري: ${r.totalPrice} ر.س`,
          r.notes ? `ملاحظات: ${r.notes}` : '',
          'الحالة: تم إتمام الحجز وتبقى الدفع (سأرفق صورة الإيصال الآن).',
        ]
          .filter(Boolean)
          .join('\n'),
    },
  },
  en: {
    dir: 'ltr',
    currency: 'SAR',
    perNight: 'night',
    kicker: 'Bram Hotel & Suites · Jeddah',
    pageTitle: 'Book Your Apartment',
    steps: [
      { id: 'apartment', label: 'Select Apartment' },
      { id: 'calendar', label: 'Availability' },
      { id: 'details', label: 'Guest Details' },
      { id: 'receipt', label: 'Receipt & Payment' },
    ],
    months: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    arrivalTimes: [
      '2:00 PM',
      '3:00 PM',
      '4:00 PM',
      'Evening (after 6:00 PM)',
      'Late arrival (after 10:00 PM)',
    ],
    step1: {
      title: 'Choose your apartment number',
      subtitle: 'Tap any apartment photo or number to open its live availability calendar.',
    },
    step2: {
      title: 'Apartment Availability Calendar',
      subtitle: 'Select the year and month, then tap an available green check-in and check-out date.',
      changeAptCta: 'Change Apartment',
      yearLabel: 'Year',
      monthLabel: 'Month',
      legendAvailable: 'Available',
      legendBooked: 'Booked',
      legendSelected: 'Your Stay',
      hintPickCheckIn: 'Select an available green day for check-in.',
      hintPickCheckOut: 'Now select a later green day for check-out.',
      hintRangeBlocked: 'One or more days in that range are booked. Please choose a continuous open period.',
      hintReady: 'Dates selected. Tap Continue to enter guest details.',
      checkInLabel: 'Check-in',
      checkOutLabel: 'Check-out',
      nightsLabel: 'Nights',
      totalLabel: 'Estimated Total',
      notSelected: 'Not selected',
      previewNote: 'Calendar availability is indicative until final confirmation by reception on WhatsApp.',
      backCta: 'Back to Apartments',
      confirmCta: 'Confirm',
      clearDatesCta: 'Clear Dates',
    },
    step3: {
      title: 'Guest Details',
      subtitle: 'Provide your details to generate your booking reference and payment receipt.',
      summaryTitle: 'Booking Summary',
      fields: {
        fullName: 'Full Name',
        fullNamePlaceholder: 'Name as shown on ID',
        phone: 'Mobile Number',
        phonePlaceholder: '05xxxxxxxx',
        idNumber: 'National ID / Iqama Number',
        idNumberPlaceholder: 'Enter ID or Iqama number',
        guests: 'Number of Guests',
        arrivalTime: 'Expected Arrival Time',
        notes: 'Additional Notes (Optional)',
        notesPlaceholder: 'e.g. baby crib or late check-in...',
      },
      errors: {
        fullName: 'Please enter the guest full name.',
        phone: 'Please enter a valid mobile number (at least 8 digits).',
        idNumber: 'Please enter a valid ID or Iqama number.',
      },
      maxGuestsHint: (max) => `Maximum capacity for this apartment: ${max} guests`,
      backCta: 'Back to Calendar',
      submitCta: 'Complete Payment',
      rateLine: 'Indicative nightly rate',
      nightsCount: (n) => (n === 1 ? '1 night' : `${n} nights`),
      totalLabel: 'Estimated Total',
    },
    step4: {
      title: 'Please wait',
      subtitle: 'Registering your reservation request and preparing your receipt...',
    },
    step5: {
      kicker: 'Final Step',
      title: 'Reservation completed — payment pending',
      subtitle:
        'Your booking request and reference number are ready. Tap Continue to view your receipt image and reach reception on WhatsApp to finalize payment.',
      refLabel: 'Booking Reference',
      statusLabel: 'Payment Pending',
      continueCta: 'Continue',
    },
    step6: {
      kicker: 'Reservation Receipt',
      title: 'Send your receipt on WhatsApp to complete payment',
      subtitle:
        'Your receipt image is ready with every reservation detail. Download or share it and open WhatsApp to finalize payment with reception.',
      receiptTitle: 'Hotel Reservation Receipt',
      receiptStatus: 'Payment Pending',
      propertyName: 'Bram Hotel & Suites',
      propertyAddress: 'Prince Mutaib Bin Abdulaziz Rd, Al-Safa District, Jeddah',
      labels: {
        reference: 'Reference',
        apartment: 'Apartment',
        guestName: 'Guest Name',
        phone: 'Mobile',
        idNumber: 'ID / Iqama',
        checkIn: 'Check-in',
        checkOut: 'Check-out',
        nights: 'Nights',
        guests: 'Guests',
        arrivalTime: 'Arrival Time',
        total: 'Estimated Total',
        issuedAt: 'Issued At',
      },
      whatsappCta: 'Contact WhatsApp to Pay',
      downloadReceiptCta: 'Download Receipt Image',
      shareReceiptCta: 'Share Receipt Directly',
      copyDetailsCta: 'Copy Booking Details',
      copiedNotice: 'Booking details copied',
      downloadedNotice: 'Receipt image downloaded',
      attachHint:
        'WhatsApp opens with your booking summary pre-filled—attach the saved receipt image to finalize payment and confirm your stay.',
      newBookingCta: 'Book Another Apartment',
      whatsappMessage: (r) =>
        [
          'Hello, I would like to complete payment and confirm my stay at Bram Hotel & Suites.',
          `Reference: ${r.reference}`,
          `Apartment: ${r.apartmentName} (${r.categoryLabel})`,
          `Guest: ${r.guestName}`,
          `Phone: ${r.guestPhone}`,
          `ID / Iqama: ${r.guestIdNumber}`,
          `Check-in: ${r.checkInIso}`,
          `Check-out: ${r.checkOutIso}`,
          `Nights: ${r.nights}`,
          `Guests: ${r.guestsCount}`,
          `Expected Arrival: ${r.arrivalTime}`,
          `Estimated Total: ${r.totalPrice} SAR`,
          r.notes ? `Notes: ${r.notes}` : '',
          'Status: Reservation completed — payment pending (attaching receipt image now).',
        ]
          .filter(Boolean)
          .join('\n'),
    },
  },
};
