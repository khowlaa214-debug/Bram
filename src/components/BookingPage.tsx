import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Loader2,
  RotateCcw,
  Share2,
} from 'lucide-react';
import {
  APARTMENTS_CONTENT,
  type ApartmentItem,
} from '../data/apartmentsContent';
import {
  BOOKING_PAGE_CONTENT,
  diffDaysIso,
  formatIsoDate,
  generateBookingReference,
  hasBookedDayInRange,
  isApartmentDateBooked,
  type BookingPageLang,
  type BookingStepId,
  type ReceiptData,
} from '../data/bookingPageContent';
import { BRAM_WHATSAPP_INTL } from '../data/contactContent';
import { generateReceiptPngBlob } from '../utils/generateReceiptImage';
import { BramFooter } from './BramFooter';

export interface BookingPageProps {
  lang: BookingPageLang;
  initialApartmentId?: string | null;
  onActionNotice: (message: string) => void;
}

function buildWhatsAppUrl(message: string): string {
  const digits = BRAM_WHATSAPP_INTL.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.26 8.26 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.23 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.07-.1-.23-.16-.48-.29Z" />
    </svg>
  );
}

function copyWithTextareaFallback(text: string): boolean {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);

  const selection = document.getSelection();
  const prevRange =
    selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;

  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }

  document.body.removeChild(textarea);
  if (prevRange && selection) {
    selection.removeAllRanges();
    selection.addRange(prevRange);
  }
  return ok;
}

export function BookingPage({
  lang,
  initialApartmentId = null,
  onActionNotice,
}: BookingPageProps) {
  const t = BOOKING_PAGE_CONTENT[lang];
  const apartments = APARTMENTS_CONTENT[lang].items;
  const isArabic = lang === 'ar';
  const BackArrow = isArabic ? ArrowRight : ArrowLeft;
  const PrevIcon = isArabic ? ChevronRight : ChevronLeft;
  const NextIcon = isArabic ? ChevronLeft : ChevronRight;

  const todayInfo = useMemo(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
      iso: formatIsoDate(now.getFullYear(), now.getMonth(), now.getDate()),
    };
  }, []);

  const availableYears = useMemo(
    () => [todayInfo.year, todayInfo.year + 1, todayInfo.year + 2],
    [todayInfo.year]
  );

  const [step, setStep] = useState<BookingStepId>(() =>
    initialApartmentId ? 'calendar' : 'apartment'
  );
  const [selectedAptId, setSelectedAptId] = useState<string | null>(
    initialApartmentId
  );
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [logoError, setLogoError] = useState(false);

  const [calYear, setCalYear] = useState<number>(todayInfo.year);
  const [calMonth, setCalMonth] = useState<number>(todayInfo.month);
  const [checkInIso, setCheckInIso] = useState<string | null>(null);
  const [checkOutIso, setCheckOutIso] = useState<string | null>(null);
  const [rangeWarning, setRangeWarning] = useState(false);

  // Guest details form
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [guestsCount, setGuestsCount] = useState(2);
  const [arrivalTime, setArrivalTime] = useState(t.arrivalTimes[0]);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<{
    fullName?: string;
    phone?: string;
    idNumber?: string;
  }>({});

  // Receipt state
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [receiptBlob, setReceiptBlob] = useState<Blob | null>(null);
  const [isGeneratingPng, setIsGeneratingPng] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const processingTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  // Sync preset apartment if launched directly from Apartments details modal
  useEffect(() => {
    if (initialApartmentId) {
      setSelectedAptId(initialApartmentId);
      setStep('calendar');
      setCheckInIso(null);
      setCheckOutIso(null);
      setRangeWarning(false);
    }
  }, [initialApartmentId]);

  useEffect(() => {
    setArrivalTime(t.arrivalTimes[0]);
  }, [t.arrivalTimes]);

  useEffect(() => {
    return () => {
      if (processingTimerRef.current !== null) {
        window.clearTimeout(processingTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const selectedApt: ApartmentItem | null = useMemo(() => {
    if (!selectedAptId) return null;
    return apartments.find((a) => a.id === selectedAptId) ?? null;
  }, [selectedAptId, apartments]);

  useEffect(() => {
    if (selectedApt && guestsCount > selectedApt.guests) {
      setGuestsCount(selectedApt.guests);
    }
  }, [selectedApt, guestsCount]);

  // Generate PNG receipt blob automatically when reaching receipt step
  useEffect(() => {
    if (step !== 'receipt' || !receipt) return;
    let active = true;
    setIsGeneratingPng(true);
    generateReceiptPngBlob(receipt, t, lang)
      .then((blob) => {
        if (active) setReceiptBlob(blob);
      })
      .finally(() => {
        if (active) setIsGeneratingPng(false);
      });
    return () => {
      active = false;
    };
  }, [step, receipt, t, lang]);

  const canShareReceiptFile = useMemo(() => {
    if (!receiptBlob || typeof navigator === 'undefined' || !navigator.canShare) {
      return false;
    }
    try {
      const file = new File([receiptBlob], 'bram-receipt.png', { type: 'image/png' });
      return navigator.canShare({ files: [file] });
    } catch {
      return false;
    }
  }, [receiptBlob]);

  const nights = useMemo(() => {
    if (!checkInIso || !checkOutIso) return 0;
    return Math.max(0, diffDaysIso(checkInIso, checkOutIso));
  }, [checkInIso, checkOutIso]);

  const estimatedTotal = selectedApt ? nights * selectedApt.nightlyPrice : 0;

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: { day: number | null; iso: string | null }[] = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: formatIsoDate(calYear, calMonth, d) });
    }
    return cells;
  }, [calYear, calMonth]);

  const activeStepperIndex =
    step === 'apartment'
      ? 0
      : step === 'calendar'
        ? 1
        : step === 'details'
          ? 2
          : 3;

  function scrollTopSmooth() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectApartment(apt: ApartmentItem) {
    setSelectedAptId(apt.id);
    setCheckInIso(null);
    setCheckOutIso(null);
    setRangeWarning(false);
    setGuestsCount(Math.min(2, apt.guests));
    setStep('calendar');
    scrollTopSmooth();
  }

  function shiftMonth(delta: -1 | 1) {
    let nextMonth = calMonth + delta;
    let nextYear = calYear;
    if (nextMonth < 0) {
      if (availableYears.includes(calYear - 1)) {
        nextMonth = 11;
        nextYear = calYear - 1;
      } else {
        return;
      }
    } else if (nextMonth > 11) {
      if (availableYears.includes(calYear + 1)) {
        nextMonth = 0;
        nextYear = calYear + 1;
      } else {
        return;
      }
    }
    setCalYear(nextYear);
    setCalMonth(nextMonth);
  }

  function handleDayClick(day: number, iso: string) {
    if (!selectedApt) return;
    setRangeWarning(false);

    if (!checkInIso || (checkInIso && checkOutIso)) {
      setCheckInIso(iso);
      setCheckOutIso(null);
      return;
    }

    if (iso <= checkInIso) {
      setCheckInIso(iso);
      setCheckOutIso(null);
      return;
    }

    if (hasBookedDayInRange(selectedApt.number, checkInIso, iso)) {
      setRangeWarning(true);
      setCheckInIso(iso);
      setCheckOutIso(null);
      return;
    }

    setCheckOutIso(iso);
  }

  function handleConfirmCalendar() {
    if (!selectedApt || !checkInIso || !checkOutIso || nights < 1) return;
    setStep('details');
    scrollTopSmooth();
  }

  function handleSubmitDetails(e: FormEvent) {
    e.preventDefault();
    if (!selectedApt || !checkInIso || !checkOutIso) return;

    const nextErrors: { fullName?: string; phone?: string; idNumber?: string } = {};
    if (fullName.trim().length < 3) nextErrors.fullName = t.step3.errors.fullName;
    if (phone.replace(/\D/g, '').length < 8) nextErrors.phone = t.step3.errors.phone;
    if (idNumber.replace(/\D/g, '').length < 6) nextErrors.idNumber = t.step3.errors.idNumber;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const now = new Date();
    const issuedLabel = formatIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
    const nextReceipt: ReceiptData = {
      reference: generateBookingReference(now.getFullYear()),
      apartmentName: selectedApt.name,
      apartmentNumber: selectedApt.number,
      categoryLabel: selectedApt.categoryLabel,
      checkInIso,
      checkOutIso,
      nights,
      nightlyPrice: selectedApt.nightlyPrice,
      totalPrice: nights * selectedApt.nightlyPrice,
      guestName: fullName.trim(),
      guestPhone: phone.trim(),
      guestIdNumber: idNumber.trim(),
      guestsCount,
      arrivalTime,
      notes: notes.trim(),
      createdAtLabel: issuedLabel,
    };

    setReceipt(nextReceipt);
    setReceiptBlob(null);
    setStep('processing');
    scrollTopSmooth();

    if (processingTimerRef.current !== null) {
      window.clearTimeout(processingTimerRef.current);
    }
    processingTimerRef.current = window.setTimeout(() => {
      setStep('pending');
      processingTimerRef.current = null;
    }, 2200);
  }

  async function ensureReceiptBlob(): Promise<Blob | null> {
    if (receiptBlob) return receiptBlob;
    if (!receipt) return null;
    setIsGeneratingPng(true);
    try {
      const blob = await generateReceiptPngBlob(receipt, t, lang);
      setReceiptBlob(blob);
      return blob;
    } finally {
      setIsGeneratingPng(false);
    }
  }

  async function handleDownloadReceipt() {
    if (!receipt) return;
    const blob = await ensureReceiptBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Bram-Receipt-${receipt.reference}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onActionNotice(t.step6.downloadedNotice);
  }

  async function handleShareReceipt() {
    if (!receipt) return;
    const blob = await ensureReceiptBlob();
    if (!blob || !navigator.share) return;
    try {
      const file = new File([blob], `Bram-Receipt-${receipt.reference}.png`, {
        type: 'image/png',
      });
      await navigator.share({
        title: t.step6.receiptTitle,
        text: t.step6.whatsappMessage(receipt),
        files: [file],
      });
    } catch {
      // user canceled share dialog — no error needed
    }
  }

  async function handleCopyDetails() {
    if (!receipt) return;
    const message = t.step6.whatsappMessage(receipt);
    let ok = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(message);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (!ok) {
      ok = copyWithTextareaFallback(message);
    }
    if (ok) {
      setIsCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setIsCopied(false);
        copyTimerRef.current = null;
      }, 2400);
      onActionNotice(t.step6.copiedNotice);
    }
  }

  function handleStartOver() {
    setSelectedAptId(null);
    setCheckInIso(null);
    setCheckOutIso(null);
    setRangeWarning(false);
    setFullName('');
    setPhone('');
    setIdNumber('');
    setNotes('');
    setErrors({});
    setReceipt(null);
    setReceiptBlob(null);
    setStep('apartment');
    scrollTopSmooth();
  }

  const calendarHint = rangeWarning
    ? t.step2.hintRangeBlocked
    : !checkInIso
      ? t.step2.hintPickCheckIn
      : !checkOutIso
        ? t.step2.hintPickCheckOut
        : t.step2.hintReady;

  return (
    <div
      id="booking-page"
      dir={t.dir}
      className="w-full overflow-x-clip bg-white text-[#232427]"
      style={{
        fontFamily: isArabic
          ? '"Cairo", system-ui, -apple-system, sans-serif'
          : '"Inter", system-ui, -apple-system, sans-serif',
      }}
    >
      <section className="bg-white px-3 pt-8 pb-10 sm:px-6 sm:pt-12 sm:pb-14 lg:px-8 lg:pt-14">
        <div className="mx-auto max-w-[1200px]">
          {/* PAGE HEADER */}
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <p className="text-[13px] font-semibold tracking-wide text-[#8F6309] sm:text-[13.5px]">
              {t.kicker}
            </p>
            <h1
              className="mt-3 font-bold tracking-tight text-[#232427]"
              style={{
                fontSize: 'clamp(1.9rem, 3.8vw, 3.1rem)',
                lineHeight: isArabic ? 1.28 : 1.15,
              }}
            >
              {t.pageTitle}
            </h1>
            <span
              aria-hidden="true"
              className="mt-5 h-[2px] w-20 rounded-full bg-gradient-to-r from-transparent via-[#BD7F01] to-transparent sm:w-24"
            />
          </div>

          {/* CLEAN LIGHT STEPPER BAR */}
          <nav
            aria-label={t.pageTitle}
            className="mx-auto mt-7 max-w-3xl rounded-2xl border-2 border-[#C6C0B4] bg-[#FAF9F6] px-3 py-3.5 sm:mt-9 sm:rounded-3xl sm:px-6 sm:py-4"
          >
            <ol className="grid grid-cols-4 gap-1.5 sm:gap-3">
              {t.steps.map((s, idx) => {
                const isDone = idx < activeStepperIndex;
                const isCurrent = idx === activeStepperIndex;
                return (
                  <li key={s.id} className="flex flex-col items-center text-center">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border-2 text-[13px] font-bold tabular-nums sm:h-9 sm:w-9 ${
                        isCurrent
                          ? 'border-[#8F6309] bg-[linear-gradient(180deg,#E6BF5A_0%,#C89119_55%,#A27008_100%)] text-[#1B1B1D]'
                          : isDone
                            ? 'border-[#8F6309] bg-[#FBF3DC] text-[#8F6309]'
                            : 'border-[#C6C0B4] bg-white text-[#6E6F75]'
                      }`}
                    >
                      {isDone ? <Check className="h-4 w-4" strokeWidth={2.8} /> : idx + 1}
                    </span>
                    <span
                      className={`mt-1.5 text-[11px] font-bold leading-snug sm:text-[12.5px] ${
                        isCurrent || isDone ? 'text-[#232427]' : 'text-[#6E6F75]'
                      }`}
                    >
                      {s.label}
                    </span>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* STEP 1 — SELECT APARTMENT (Photo + Number ONLY, zero extra details) */}
          {step === 'apartment' && (
            <div className="mt-8 sm:mt-10">
              <div className="text-center">
                <h2 className="text-[21px] font-bold text-[#232427] sm:text-[26px]">
                  {t.step1.title}
                </h2>
                <p className="mx-auto mt-2 max-w-[54ch] text-[14px] leading-[1.85] text-[#4E4F54] sm:text-[15.5px]">
                  {t.step1.subtitle}
                </p>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
                {apartments.map((apt) => {
                  const hasErr = imgErrors[apt.id];
                  return (
                    <button
                      key={apt.id}
                      type="button"
                      onClick={() => handleSelectApartment(apt)}
                      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border-2 border-[#C6C0B4] bg-white text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8F6309] hover:shadow-[0_14px_28px_-18px_rgba(35,36,39,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BD7F01]"
                    >
                      <div className="aspect-[11/10] w-full overflow-hidden border-b-2 border-[#E4E0D7] bg-[#F4F2ED] sm:aspect-[4/3]">
                        {!hasErr ? (
                          <img
                            src={apt.image}
                            alt={apt.name}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setImgErrors((prev) => ({ ...prev, [apt.id]: true }))
                            }
                            className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[#F6F4EF] text-[#BD7F01]">
                            <BedDouble className="h-8 w-8" strokeWidth={1.6} />
                          </div>
                        )}
                      </div>

                      <div className="flex w-full items-center justify-center px-3 py-3.5 sm:py-4">
                        <span className="text-[17px] font-bold text-[#232427] tabular-nums transition-colors group-hover:text-[#8F6309] sm:text-[20px]">
                          {apt.name}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2 — INTERACTIVE AVAILABILITY CALENDAR */}
          {step === 'calendar' && selectedApt && (
            <div className="mx-auto mt-8 max-w-4xl sm:mt-10">
              {/* Selected Apartment Compact Header */}
              <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border-2 border-[#C6C0B4] bg-[#FAF9F6] p-4 sm:flex-row sm:rounded-3xl sm:p-5">
                <div className="flex items-center gap-3.5">
                  <img
                    src={selectedApt.image}
                    alt={selectedApt.name}
                    referrerPolicy="no-referrer"
                    className="h-16 w-20 shrink-0 rounded-xl border-2 border-[#C6C0B4] object-cover sm:h-18 sm:w-24"
                  />
                  <div>
                    <p className="text-[12px] font-bold text-[#8F6309]">
                      {selectedApt.categoryLabel}
                    </p>
                    <h2 className="text-[19px] font-bold text-[#232427] tabular-nums sm:text-[22px]">
                      {selectedApt.name}
                    </h2>
                    <p className="text-[13px] font-semibold text-[#55565C] tabular-nums">
                      {selectedApt.nightlyPrice} {t.currency} / {t.perNight}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setStep('apartment');
                    scrollTopSmooth();
                  }}
                  className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-[#3A3B3F] bg-white px-5 py-1.5 text-[13.5px] font-bold text-[#232427] transition-colors hover:bg-[#F3F1EC]"
                >
                  {t.step2.changeAptCta}
                </button>
              </div>

              {/* Calendar Main Panel */}
              <div className="mt-5 rounded-2xl border-2 border-[#C6C0B4] bg-white p-4 sm:rounded-3xl sm:p-6 md:p-7">
                <div className="text-center">
                  <h3 className="inline-flex items-center justify-center gap-2 text-[20px] font-bold text-[#232427] sm:text-[24px]">
                    <Calendar className="h-5 w-5 text-[#BD7F01]" strokeWidth={2.2} />
                    <span>{t.step2.title}</span>
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-[56ch] text-[13.5px] leading-[1.8] text-[#4E4F54] sm:text-[14.5px]">
                    {t.step2.subtitle}
                  </p>
                </div>

                {/* Year Selector */}
                <div className="mt-6 border-t-2 border-[#E4E0D7] pt-5">
                  <p className="text-[12.5px] font-bold text-[#5D5E64]">
                    {t.step2.yearLabel}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {availableYears.map((yr) => {
                      const active = calYear === yr;
                      return (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => {
                            setCalYear(yr);
                            if (yr === todayInfo.year && calMonth < todayInfo.month) {
                              setCalMonth(todayInfo.month);
                            }
                          }}
                          className={`min-h-[40px] cursor-pointer rounded-full border-2 px-5 py-1.5 text-[14px] font-bold tabular-nums transition-colors ${
                            active
                              ? 'border-[#8F6309] bg-[linear-gradient(180deg,#E6BF5A_0%,#C89119_55%,#A27008_100%)] text-[#1B1B1D]'
                              : 'border-[#C6C0B4] bg-[#FAF9F6] text-[#2B2C30] hover:border-[#3A3B3F]'
                          }`}
                        >
                          {yr}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Month Name Selector Grid */}
                <div className="mt-5">
                  <p className="text-[12.5px] font-bold text-[#5D5E64]">
                    {t.step2.monthLabel}
                  </p>
                  <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                    {t.months.map((mName, idx) => {
                      const active = calMonth === idx;
                      const isPastMonth =
                        calYear === todayInfo.year && idx < todayInfo.month;
                      return (
                        <button
                          key={mName}
                          type="button"
                          disabled={isPastMonth}
                          onClick={() => setCalMonth(idx)}
                          className={`min-h-[38px] rounded-xl border-2 px-2 py-1.5 text-[12.5px] font-bold transition-colors sm:text-[13px] ${
                            active
                              ? 'cursor-pointer border-[#8F6309] bg-[#FBF3DC] text-[#8F6309]'
                              : isPastMonth
                                ? 'cursor-not-allowed border-[#EAE6DE] bg-[#F7F6F3] text-[#B0AFA9]'
                                : 'cursor-pointer border-[#D7D1C5] bg-white text-[#2B2C30] hover:border-[#8F6309]'
                          }`}
                        >
                          {mName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Active Month Bar + Legend */}
                <div className="mt-6 flex flex-col items-center justify-between gap-3 border-y-2 border-[#C6C0B4] py-3.5 sm:flex-row">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => shiftMonth(-1)}
                      aria-label={isArabic ? 'الشهر السابق' : 'Previous month'}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-[#C6C0B4] bg-white text-[#232427] hover:border-[#8F6309]"
                    >
                      <PrevIcon className="h-4.5 w-4.5" strokeWidth={2.4} />
                    </button>
                    <span className="min-w-[140px] text-center text-[17px] font-bold text-[#232427] tabular-nums">
                      {t.months[calMonth]} {calYear}
                    </span>
                    <button
                      type="button"
                      onClick={() => shiftMonth(1)}
                      aria-label={isArabic ? 'الشهر التالي' : 'Next month'}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-[#C6C0B4] bg-white text-[#232427] hover:border-[#8F6309]"
                    >
                      <NextIcon className="h-4.5 w-4.5" strokeWidth={2.4} />
                    </button>
                  </div>

                  {/* Color Legend */}
                  <div className="flex flex-wrap items-center justify-center gap-4 text-[12.5px] font-bold">
                    <span className="inline-flex items-center gap-1.5 text-[#1A5A2B]">
                      <span className="h-3.5 w-3.5 rounded-md border-2 border-[#5BAA72] bg-[#E3F5E8]" />
                      {t.step2.legendAvailable}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#8E222B]">
                      <span className="h-3.5 w-3.5 rounded-md border-2 border-[#D77E86] bg-[#FDE6E8]" />
                      {t.step2.legendBooked}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#8F6309]">
                      <span className="h-3.5 w-3.5 rounded-md border-2 border-[#8F6309] bg-[#E6BF5A]" />
                      {t.step2.legendSelected}
                    </span>
                  </div>
                </div>

                {/* Weekday Header */}
                <div className="mt-4 grid grid-cols-7 gap-1 text-center sm:gap-2">
                  {t.weekdays.map((wd) => (
                    <div
                      key={wd}
                      className="truncate py-1.5 text-[9.5px] font-bold text-[#5D5E64] min-[390px]:text-[11px] sm:text-[13px]"
                    >
                      {wd}
                    </div>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="mt-1 grid grid-cols-7 gap-1 sm:gap-2">
                  {calendarCells.map((cell, idx) => {
                    if (cell.day === null || !cell.iso) {
                      return <div key={`empty-${idx}`} aria-hidden="true" />;
                    }
                    const isPast = cell.iso < todayInfo.iso;
                    const isBooked = isApartmentDateBooked(
                      selectedApt.number,
                      calYear,
                      calMonth,
                      cell.day
                    );
                    const isCheckIn = cell.iso === checkInIso;
                    const isCheckOut = cell.iso === checkOutIso;
                    const isInRange =
                      !!checkInIso &&
                      !!checkOutIso &&
                      cell.iso > checkInIso &&
                      cell.iso < checkOutIso;

                    const isDisabled = isPast || isBooked;

                    let cellClasses =
                      'border-[#79BE8C] bg-[#EBF7EE] text-[#165528] hover:border-[#2F8046] hover:bg-[#DCF1E1] cursor-pointer';
                    if (isPast) {
                      cellClasses =
                        'border-[#E7E3DA] bg-[#F5F4F0] text-[#ABA9A2] cursor-not-allowed';
                    } else if (isBooked) {
                      cellClasses =
                        'border-[#DA8A91] bg-[#FDEAEB] text-[#8F212B] cursor-not-allowed line-through';
                    } else if (isCheckIn || isCheckOut) {
                      cellClasses =
                        'border-[#8F6309] bg-[linear-gradient(180deg,#F5DD96_0%,#D9A52E_100%)] text-[#1B1B1D] shadow-[0_4px_12px_-6px_rgba(143,99,9,0.55)] cursor-pointer';
                    } else if (isInRange) {
                      cellClasses =
                        'border-[#D4AE4E] bg-[#FBF2D6] text-[#5F4105] cursor-pointer';
                    }

                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => handleDayClick(cell.day as number, cell.iso as string)}
                        aria-label={`${cell.iso} — ${
                          isBooked
                            ? t.step2.legendBooked
                            : isPast
                              ? ''
                              : t.step2.legendAvailable
                        }`}
                        className={`flex min-h-[46px] flex-col items-center justify-center rounded-xl border-2 text-[13.5px] font-bold tabular-nums transition-colors sm:min-h-[54px] sm:text-[15px] ${cellClasses}`}
                      >
                        <span>{cell.day}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Selection Hint */}
                <p
                  className={`mt-5 rounded-xl border-2 px-4 py-2.5 text-center text-[13.5px] font-bold ${
                    rangeWarning
                      ? 'border-[#DA8A91] bg-[#FDEAEB] text-[#8F212B]'
                      : 'border-[#E0DAD0] bg-[#FAF9F6] text-[#3A3B3F]'
                  }`}
                >
                  {calendarHint}
                </p>

                {/* Selection Summary Strip */}
                <div className="mt-5 grid grid-cols-2 gap-3 border-t-2 border-[#C6C0B4] pt-5 sm:grid-cols-4">
                  <div className="rounded-xl border-2 border-[#E0DAD0] bg-[#FAF9F6] p-3 text-center">
                    <p className="text-[11.5px] font-semibold text-[#5D5E64]">
                      {t.step2.checkInLabel}
                    </p>
                    <p className="mt-1 text-[13.5px] font-bold text-[#232427] tabular-nums sm:text-[14.5px]">
                      {checkInIso ?? t.step2.notSelected}
                    </p>
                  </div>
                  <div className="rounded-xl border-2 border-[#E0DAD0] bg-[#FAF9F6] p-3 text-center">
                    <p className="text-[11.5px] font-semibold text-[#5D5E64]">
                      {t.step2.checkOutLabel}
                    </p>
                    <p className="mt-1 text-[13.5px] font-bold text-[#232427] tabular-nums sm:text-[14.5px]">
                      {checkOutIso ?? t.step2.notSelected}
                    </p>
                  </div>
                  <div className="rounded-xl border-2 border-[#E0DAD0] bg-[#FAF9F6] p-3 text-center">
                    <p className="text-[11.5px] font-semibold text-[#5D5E64]">
                      {t.step2.nightsLabel}
                    </p>
                    <p className="mt-1 text-[14.5px] font-bold text-[#232427] tabular-nums">
                      {nights > 0 ? nights : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl border-2 border-[#C89119] bg-[#FBF3DC] p-3 text-center">
                    <p className="text-[11.5px] font-semibold text-[#7A5407]">
                      {t.step2.totalLabel}
                    </p>
                    <p className="mt-1 text-[14.5px] font-bold text-[#232427] tabular-nums">
                      {estimatedTotal > 0 ? `${estimatedTotal} ${t.currency}` : '—'}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-center text-[12px] font-medium text-[#64656B]">
                  {t.step2.previewNote}
                </p>

                {/* Action Buttons */}
                <div className="mt-6 flex flex-col-reverse items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('apartment');
                      scrollTopSmooth();
                    }}
                    className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-full border-2 border-[#3A3B3F] bg-white px-6 py-2 text-[14px] font-bold text-[#232427] hover:bg-[#FAF9F6]"
                  >
                    <BackArrow className="h-4 w-4" strokeWidth={2.2} />
                    <span>{t.step2.backCta}</span>
                  </button>

                  {(checkInIso || checkOutIso) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCheckInIso(null);
                        setCheckOutIso(null);
                        setRangeWarning(false);
                      }}
                      className="inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-full border-2 border-[#C6C0B4] bg-[#FAF9F6] px-5 py-2 text-[13.5px] font-bold text-[#4E4F54] hover:border-[#3A3B3F]"
                    >
                      {t.step2.clearDatesCta}
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={!checkInIso || !checkOutIso || nights < 1}
                    onClick={handleConfirmCalendar}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full border-2 border-[#8F6309] bg-[linear-gradient(180deg,#E6BF5A_0%,#C89119_55%,#A27008_100%)] px-10 py-2.5 text-[15px] font-bold text-[#1B1B1D] transition-transform hover:-translate-y-0.5 active:scale-[0.985] enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {t.step2.confirmCta}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3 — GUEST DETAILS FORM */}
          {step === 'details' && selectedApt && checkInIso && checkOutIso && (
            <form
              onSubmit={handleSubmitDetails}
              noValidate
              className="mx-auto mt-8 max-w-5xl sm:mt-10"
            >
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                {/* Form Fields */}
                <div className="rounded-2xl border-2 border-[#C6C0B4] bg-white p-5 sm:rounded-3xl sm:p-7 lg:col-span-7">
                  <h2 className="text-[22px] font-bold text-[#232427] sm:text-[25px]">
                    {t.step3.title}
                  </h2>
                  <p className="mt-1.5 text-[14px] leading-[1.8] text-[#4E4F54]">
                    {t.step3.subtitle}
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-4 border-t-2 border-[#E4E0D7] pt-6 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="booking-full-name"
                        className="mb-1.5 block text-[13.5px] font-bold text-[#232427]"
                      >
                        {t.step3.fields.fullName}
                      </label>
                      <input
                        id="booking-full-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          setErrors((prev) => ({ ...prev, fullName: undefined }));
                        }}
                        placeholder={t.step3.fields.fullNamePlaceholder}
                        className="h-[46px] w-full rounded-xl border-2 border-[#C6C0B4] bg-[#FAF9F6] px-4 text-[14px] font-semibold text-[#232427] placeholder:text-[#787980] focus:border-[#8F6309] focus:bg-white focus:outline-none"
                      />
                      {errors.fullName && (
                        <p className="mt-1 text-[12.5px] font-bold text-[#9C232D]">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="booking-phone"
                        className="mb-1.5 block text-[13.5px] font-bold text-[#232427]"
                      >
                        {t.step3.fields.phone}
                      </label>
                      <input
                        id="booking-phone"
                        type="tel"
                        dir="ltr"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          setErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                        placeholder={t.step3.fields.phonePlaceholder}
                        className="h-[46px] w-full rounded-xl border-2 border-[#C6C0B4] bg-[#FAF9F6] px-4 text-start text-[14px] font-semibold text-[#232427] tabular-nums placeholder:text-[#787980] focus:border-[#8F6309] focus:bg-white focus:outline-none"
                      />
                      {errors.phone && (
                        <p className="mt-1 text-[12.5px] font-bold text-[#9C232D]">
                          {errors.phone}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="booking-id-number"
                        className="mb-1.5 block text-[13.5px] font-bold text-[#232427]"
                      >
                        {t.step3.fields.idNumber}
                      </label>
                      <input
                        id="booking-id-number"
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        value={idNumber}
                        onChange={(e) => {
                          setIdNumber(e.target.value);
                          setErrors((prev) => ({ ...prev, idNumber: undefined }));
                        }}
                        placeholder={t.step3.fields.idNumberPlaceholder}
                        className="h-[46px] w-full rounded-xl border-2 border-[#C6C0B4] bg-[#FAF9F6] px-4 text-start text-[14px] font-semibold text-[#232427] tabular-nums placeholder:text-[#787980] focus:border-[#8F6309] focus:bg-white focus:outline-none"
                      />
                      {errors.idNumber && (
                        <p className="mt-1 text-[12.5px] font-bold text-[#9C232D]">
                          {errors.idNumber}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="booking-guests"
                        className="mb-1.5 block text-[13.5px] font-bold text-[#232427]"
                      >
                        {t.step3.fields.guests}
                      </label>
                      <select
                        id="booking-guests"
                        value={guestsCount}
                        onChange={(e) => setGuestsCount(Number(e.target.value))}
                        className="h-[46px] w-full rounded-xl border-2 border-[#C6C0B4] bg-[#FAF9F6] px-3.5 text-[14px] font-bold text-[#232427] focus:border-[#8F6309] focus:bg-white focus:outline-none"
                      >
                        {Array.from({ length: selectedApt.guests }, (_, i) => i + 1).map(
                          (count) => (
                            <option key={count} value={count}>
                              {count}
                            </option>
                          )
                        )}
                      </select>
                      <p className="mt-1 text-[12px] font-medium text-[#5D5E64]">
                        {t.step3.maxGuestsHint(selectedApt.guests)}
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="booking-arrival"
                        className="mb-1.5 block text-[13.5px] font-bold text-[#232427]"
                      >
                        {t.step3.fields.arrivalTime}
                      </label>
                      <select
                        id="booking-arrival"
                        value={arrivalTime}
                        onChange={(e) => setArrivalTime(e.target.value)}
                        className="h-[46px] w-full rounded-xl border-2 border-[#C6C0B4] bg-[#FAF9F6] px-3.5 text-[14px] font-bold text-[#232427] focus:border-[#8F6309] focus:bg-white focus:outline-none"
                      >
                        {t.arrivalTimes.map((time) => (
                          <option key={time} value={time}>
                            {time}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="booking-notes"
                        className="mb-1.5 block text-[13.5px] font-bold text-[#232427]"
                      >
                        {t.step3.fields.notes}
                      </label>
                      <textarea
                        id="booking-notes"
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={t.step3.fields.notesPlaceholder}
                        className="w-full rounded-xl border-2 border-[#C6C0B4] bg-[#FAF9F6] px-4 py-3 text-[14px] font-semibold text-[#232427] placeholder:text-[#787980] focus:border-[#8F6309] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Booking Summary Sidebar */}
                <aside className="rounded-2xl border-2 border-[#C6C0B4] bg-[#FAF9F6] p-5 sm:rounded-3xl sm:p-6 lg:col-span-5">
                  <h3 className="text-[17px] font-bold text-[#232427]">
                    {t.step3.summaryTitle}
                  </h3>

                  <div className="mt-4 overflow-hidden rounded-2xl border-2 border-[#D7D1C5] bg-white">
                    <img
                      src={selectedApt.image}
                      alt={selectedApt.name}
                      referrerPolicy="no-referrer"
                      className="aspect-[16/10] w-full object-cover"
                    />
                    <div className="p-3.5">
                      <p className="text-[12px] font-bold text-[#8F6309]">
                        {selectedApt.categoryLabel}
                      </p>
                      <p className="text-[18px] font-bold text-[#232427] tabular-nums">
                        {selectedApt.name}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-4 divide-y divide-[#D7D1C5] text-[13.5px]">
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="font-semibold text-[#5D5E64]">
                        {t.step2.checkInLabel}
                      </dt>
                      <dd className="font-bold text-[#232427] tabular-nums">
                        {checkInIso}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="font-semibold text-[#5D5E64]">
                        {t.step2.checkOutLabel}
                      </dt>
                      <dd className="font-bold text-[#232427] tabular-nums">
                        {checkOutIso}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="font-semibold text-[#5D5E64]">
                        {t.step2.nightsLabel}
                      </dt>
                      <dd className="font-bold text-[#232427] tabular-nums">
                        {t.step3.nightsCount(nights)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="font-semibold text-[#5D5E64]">{t.step3.rateLine}</dt>
                      <dd className="font-bold text-[#232427] tabular-nums">
                        {selectedApt.nightlyPrice} {t.currency}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-3 flex items-center justify-between rounded-xl border-2 border-[#C89119] bg-[#FBF3DC] px-4 py-3.5">
                    <span className="text-[14px] font-bold text-[#5C4005]">
                      {t.step3.totalLabel}
                    </span>
                    <span className="text-[20px] font-bold text-[#232427] tabular-nums">
                      {estimatedTotal} {t.currency}
                    </span>
                  </div>
                </aside>
              </div>

              {/* Centered Complete Payment Button */}
              <div className="mt-8 flex flex-col items-center justify-center gap-3">
                <button
                  type="submit"
                  className="inline-flex min-h-[54px] w-full max-w-[320px] cursor-pointer items-center justify-center rounded-full border-2 border-[#8F6309] bg-[linear-gradient(180deg,#E6BF5A_0%,#C89119_55%,#A27008_100%)] px-8 py-3 text-[16px] font-bold text-[#1B1B1D] shadow-[0_10px_24px_-10px_rgba(166,114,10,0.48)] transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.985]"
                >
                  {t.step3.submitCta}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep('calendar');
                    scrollTopSmooth();
                  }}
                  className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-full border-2 border-[#3A3B3F] bg-white px-6 py-1.5 text-[13.5px] font-bold text-[#232427] hover:bg-[#FAF9F6]"
                >
                  <BackArrow className="h-4 w-4" strokeWidth={2.2} />
                  <span>{t.step3.backCta}</span>
                </button>
              </div>
            </form>
          )}

          {/* STEP 4 — SPINNING LOADER ("يرجى الانتظار") */}
          {step === 'processing' && (
            <div className="mx-auto mt-10 flex max-w-xl flex-col items-center justify-center rounded-3xl border-2 border-[#C6C0B4] bg-[#FAF9F6] px-6 py-16 text-center sm:py-20">
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#EAE3D2] bg-white shadow-sm">
                <Loader2
                  className="h-10 w-10 animate-spin text-[#BD7F01]"
                  strokeWidth={2.4}
                />
              </div>
              <h2 className="mt-6 text-[23px] font-bold text-[#232427] sm:text-[26px]">
                {t.step4.title}
              </h2>
              <p className="mt-2 max-w-[40ch] text-[14.5px] leading-[1.85] text-[#55565C]">
                {t.step4.subtitle}
              </p>
            </div>
          )}

          {/* STEP 5 — RESERVATION COMPLETED, PAYMENT PENDING */}
          {step === 'pending' && receipt && (
            <div className="mx-auto mt-10 flex max-w-xl flex-col items-center rounded-3xl border-2 border-[#C6C0B4] bg-[#FAF9F6] px-6 py-12 text-center sm:px-10 sm:py-14">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#C89119] bg-[#FBF3DC] text-[#8F6309]">
                <CheckCircle2 className="h-8 w-8" strokeWidth={2.2} />
              </div>

              <p className="mt-4 text-[13px] font-bold text-[#8F6309]">
                {t.step5.kicker}
              </p>
              <h2 className="mt-2 text-[23px] font-bold leading-snug text-[#232427] sm:text-[28px]">
                {t.step5.title}
              </h2>
              <p className="mt-3 max-w-[46ch] text-[14.5px] leading-[1.85] text-[#4E4F54]">
                {t.step5.subtitle}
              </p>

              <div className="mt-6 w-full max-w-sm rounded-2xl border-2 border-[#C6C0B4] bg-white p-4">
                <p className="text-[12px] font-semibold text-[#5D5E64]">
                  {t.step5.refLabel}
                </p>
                <p
                  dir="ltr"
                  className="mt-1 text-[22px] font-bold tracking-wider text-[#232427] tabular-nums"
                >
                  {receipt.reference}
                </p>
                <span className="mt-2 inline-flex rounded-full border-2 border-[#C89119] bg-[#FBF3DC] px-3.5 py-0.5 text-[12px] font-bold text-[#8F6309]">
                  {t.step5.statusLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep('receipt');
                  scrollTopSmooth();
                }}
                className="mt-8 inline-flex min-h-[52px] w-full max-w-[260px] cursor-pointer items-center justify-center rounded-full border-2 border-[#8F6309] bg-[linear-gradient(180deg,#E6BF5A_0%,#C89119_55%,#A27008_100%)] px-8 py-2.5 text-[15.5px] font-bold text-[#1B1B1D] transition-transform hover:-translate-y-0.5 active:scale-[0.985]"
              >
                {t.step5.continueCta}
              </button>
            </div>
          )}

          {/* STEP 6 — VISUAL RECEIPT IMAGE & WHATSAPP HANDOFF */}
          {step === 'receipt' && receipt && (
            <div className="mx-auto mt-8 max-w-3xl sm:mt-10">
              <div className="text-center">
                <p className="text-[13px] font-bold text-[#8F6309]">
                  {t.step6.kicker}
                </p>
                <h2 className="mt-1.5 text-[23px] font-bold text-[#232427] sm:text-[28px]">
                  {t.step6.title}
                </h2>
                <p className="mx-auto mt-2 max-w-[54ch] text-[14.5px] leading-[1.85] text-[#4E4F54]">
                  {t.step6.subtitle}
                </p>
              </div>

              {/* Clean Light Printable Receipt Card */}
              <div className="mt-7 rounded-3xl border-2 border-[#C6C0B4] bg-[#FAF9F6] p-5 sm:p-8">
                <div className="flex flex-col items-center border-b-2 border-[#C6C0B4] pb-6 text-center">
                  {!logoError ? (
                    <img
                      src="/assets/aistudio/image_21a0227c.png"
                      alt="Bram Hotel & Suites"
                      referrerPolicy="no-referrer"
                      onError={() => setLogoError(true)}
                      className="h-auto w-[156px] object-contain sm:w-[184px]"
                    />
                  ) : (
                    <span className="text-xl font-bold text-[#232427]">
                      {t.step6.propertyName}
                    </span>
                  )}

                  <h3 className="mt-3 text-[19px] font-bold text-[#232427] sm:text-[22px]">
                    {t.step6.receiptTitle}
                  </h3>
                  <p className="mt-1 text-[13px] font-medium text-[#55565C]">
                    {t.step6.propertyAddress}
                  </p>
                  <span className="mt-3 inline-flex rounded-full border-2 border-[#C89119] bg-[#FBF3DC] px-4 py-1 text-[12.5px] font-bold text-[#8F6309]">
                    {t.step6.receiptStatus}
                  </span>
                </div>

                <dl className="mt-5 grid grid-cols-1 gap-x-8 rounded-2xl border-2 border-[#D7D1C5] bg-white px-5 py-2 sm:grid-cols-2">
                  {[
                    { k: t.step6.labels.reference, v: receipt.reference, ltr: true },
                    {
                      k: t.step6.labels.apartment,
                      v: `${receipt.apartmentName} · ${receipt.categoryLabel}`,
                    },
                    { k: t.step6.labels.guestName, v: receipt.guestName },
                    { k: t.step6.labels.phone, v: receipt.guestPhone, ltr: true },
                    { k: t.step6.labels.idNumber, v: receipt.guestIdNumber, ltr: true },
                    { k: t.step6.labels.checkIn, v: receipt.checkInIso, ltr: true },
                    { k: t.step6.labels.checkOut, v: receipt.checkOutIso, ltr: true },
                    { k: t.step6.labels.nights, v: String(receipt.nights) },
                    { k: t.step6.labels.guests, v: String(receipt.guestsCount) },
                    { k: t.step6.labels.arrivalTime, v: receipt.arrivalTime },
                    { k: t.step6.labels.issuedAt, v: receipt.createdAtLabel, ltr: true },
                  ].map((row) => (
                    <div
                      key={row.k}
                      className="flex items-center justify-between gap-3 border-b border-[#EAE5DC] py-3 text-[13.5px]"
                    >
                      <dt className="font-semibold text-[#5D5E64]">{row.k}</dt>
                      <dd
                        dir={row.ltr ? 'ltr' : undefined}
                        className="font-bold text-[#232427] tabular-nums"
                      >
                        {row.v}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-4 flex items-center justify-between rounded-2xl border-2 border-[#C89119] bg-[#FBF3DC] px-5 py-4">
                  <span className="text-[15px] font-bold text-[#5C4005]">
                    {t.step6.labels.total}
                  </span>
                  <span className="text-[22px] font-bold text-[#232427] tabular-nums sm:text-[25px]">
                    {receipt.totalPrice} {t.currency}
                  </span>
                </div>

                {/* Primary Actions: WhatsApp + Download/Share PNG Receipt */}
                <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap">
                  <a
                    href={buildWhatsAppUrl(t.step6.whatsappMessage(receipt))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-[#8F6309] bg-[linear-gradient(180deg,#E6BF5A_0%,#C89119_55%,#A27008_100%)] px-6 py-2.5 text-[14.5px] font-bold text-[#1B1B1D] transition-transform hover:-translate-y-0.5 active:scale-[0.985] sm:min-w-[230px]"
                  >
                    <WhatsAppIcon className="h-5 w-5 shrink-0" />
                    <span>{t.step6.whatsappCta}</span>
                  </a>

                  <button
                    type="button"
                    disabled={isGeneratingPng}
                    onClick={handleDownloadReceipt}
                    className="inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-[#3A3B3F] bg-white px-6 py-2.5 text-[14px] font-bold text-[#232427] transition-colors hover:bg-[#F3F1EC] disabled:opacity-60"
                  >
                    <Download className="h-4.5 w-4.5 shrink-0" strokeWidth={2.2} />
                    <span>{t.step6.downloadReceiptCta}</span>
                  </button>

                  {canShareReceiptFile && (
                    <button
                      type="button"
                      onClick={handleShareReceipt}
                      className="inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-[#3A3B3F] bg-white px-6 py-2.5 text-[14px] font-bold text-[#232427] transition-colors hover:bg-[#F3F1EC]"
                    >
                      <Share2 className="h-4.5 w-4.5 shrink-0" strokeWidth={2.2} />
                      <span>{t.step6.shareReceiptCta}</span>
                    </button>
                  )}
                </div>

                <p className="mt-4 text-center text-[12.5px] leading-relaxed font-medium text-[#55565C]">
                  {t.step6.attachHint}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3 border-t-2 border-[#D7D1C5] pt-5">
                  <button
                    type="button"
                    onClick={handleCopyDetails}
                    className={`inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full border-2 px-5 py-1.5 text-[13px] font-bold transition-colors ${
                      isCopied
                        ? 'border-[#8F6309] bg-[#FBF3DC] text-[#8F6309]'
                        : 'border-[#C6C0B4] bg-white text-[#232427] hover:border-[#3A3B3F]'
                    }`}
                  >
                    {isCopied ? (
                      <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                    ) : (
                      <Copy className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                    )}
                    <span>{isCopied ? t.step6.copiedNotice : t.step6.copyDetailsCta}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleStartOver}
                    className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full border-2 border-[#C6C0B4] bg-white px-5 py-1.5 text-[13px] font-bold text-[#4E4F54] hover:border-[#3A3B3F]"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                    <span>{t.step6.newBookingCta}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SHARED FOOTER */}
      <BramFooter lang={lang} />
    </div>
  );
}

export default BookingPage;
