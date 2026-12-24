import { Clock, Phone } from 'lucide-react';
import {
  BRAM_PHONE_LOCAL,
  BRAM_WHATSAPP_INTL,
  CONTACT_CONTENT,
  type ContactLang,
} from '../data/contactContent';
import { BramFooter } from './BramFooter';

export interface ContactPageProps {
  lang: ContactLang;
  onActionNotice?: (message: string) => void;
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

export function ContactPage({ lang }: ContactPageProps) {
  const t = CONTACT_CONTENT[lang];
  const isArabic = lang === 'ar';
  const whatsappUrl = buildWhatsAppUrl(t.whatsappMessage);

  return (
    <div
      id="contact-page"
      dir={t.dir}
      className="w-full overflow-x-clip bg-white text-[#232427]"
      style={{
        fontFamily: isArabic
          ? '"Cairo", system-ui, -apple-system, sans-serif'
          : '"Inter", system-ui, -apple-system, sans-serif',
      }}
    >
      {/* 1. TYPOGRAPHIC HERO — Pure white canvas, direct WhatsApp & Call buttons */}
      <section className="bg-white px-4 pt-10 pb-8 sm:px-6 sm:pt-14 sm:pb-10 md:pt-18 lg:px-8 lg:pt-20">
        <div className="mx-auto max-w-[1140px]">
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <p className="text-[13px] font-semibold tracking-wide text-[#8F6309] sm:text-[13.5px]">
              {t.hero.kicker}
            </p>

            <h1
              className="mt-4 font-bold tracking-tight text-[#232427]"
              style={{
                fontSize: 'clamp(2rem, 4vw, 3.35rem)',
                lineHeight: isArabic ? 1.28 : 1.14,
                textWrap: 'balance',
              }}
            >
              {t.hero.title}
            </h1>

            <span
              aria-hidden="true"
              className="mt-6 h-[2px] w-20 rounded-full bg-gradient-to-r from-transparent via-[#BD7F01] to-transparent sm:w-24"
            />

            <p className="mt-6 max-w-[56ch] text-[15px] leading-[1.9] text-[#4E4F54] sm:text-[16.5px] md:text-[17px]">
              {t.hero.description}
            </p>

            {/* Primary & Secondary Actions — Distinct thicker borders */}
            <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:mt-9 sm:w-auto sm:flex-row sm:items-center sm:gap-4">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-[#8F6309] bg-[linear-gradient(180deg,#E6BF5A_0%,#C89119_55%,#A27008_100%)] px-7 py-2.5 text-[14.5px] font-bold text-[#1B1B1D] shadow-[0_8px_20px_-8px_rgba(166,114,10,0.44)] transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3A3B3F]"
              >
                <WhatsAppIcon className="h-4.5 w-4.5 shrink-0" />
                <span>{t.hero.whatsappCta}</span>
              </a>

              <a
                href={`tel:${BRAM_PHONE_LOCAL}`}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-[#3A3B3F] bg-white px-7 py-2.5 text-[14.5px] font-bold text-[#232427] transition-colors duration-150 hover:bg-[#FAF9F6] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BD7F01]"
              >
                <Phone className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                <span>{t.hero.callCta}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. RECEPTION HOURS — Inset centered container, thicker borders */}
      <section className="bg-white px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <div className="mx-auto max-w-[1140px] rounded-2xl border-2 border-[#C6C0B4] bg-[#FAF9F6] px-6 py-9 text-center sm:rounded-3xl sm:px-10 sm:py-12">
          <p className="text-[13px] font-semibold tracking-wide text-[#8F6309]">
            {t.reception.hoursKicker}
          </p>
          <h2 className="mt-2 inline-flex flex-wrap items-center justify-center gap-2 text-[21px] font-bold text-[#232427] sm:text-[25px]">
            <Clock className="h-5 w-5 shrink-0 text-[#BD7F01]" strokeWidth={2.2} />
            <span>{t.reception.hoursTitle}</span>
          </h2>
          <p className="mt-3 text-[17px] font-bold text-[#232427] tabular-nums sm:text-[18px]">
            {t.reception.hoursValue}
          </p>
          <p className="mx-auto mt-2 max-w-[54ch] text-[14.5px] leading-[1.85] text-[#4E4F54]">
            {t.reception.hoursDesc}
          </p>
        </div>
      </section>

      {/* 3. QUICK INQUIRY GUIDE — Balanced 3-column typographic strip */}
      <section className="bg-white px-4 pt-6 pb-8 sm:px-6 sm:pt-8 sm:pb-10 lg:px-8 lg:pt-10 lg:pb-12">
        <div className="mx-auto max-w-[1140px]">
          <div className="max-w-2xl">
            <p className="text-[13px] font-semibold tracking-wide text-[#8F6309]">
              {t.tips.kicker}
            </p>
            <h2
              className="mt-1.5 font-bold tracking-tight text-[#232427]"
              style={{
                fontSize: 'clamp(1.35rem, 2.2vw, 1.85rem)',
                lineHeight: isArabic ? 1.32 : 1.2,
                textWrap: 'balance',
              }}
            >
              {t.tips.heading}
            </h2>
          </div>

          <div className="mt-6 grid grid-cols-1 border-y-2 border-[#C6C0B4] md:grid-cols-3">
            {t.tips.items.map((item, idx) => (
              <div
                key={item.number}
                className={`py-6 md:py-7 ${
                  idx > 0
                    ? 'border-t-2 border-[#C6C0B4] md:border-t-0 md:border-s-2 md:ps-7'
                    : 'md:ps-0'
                } ${idx < t.tips.items.length - 1 ? 'md:pe-7' : 'md:pe-0'}`}
              >
                <span className="text-[13.5px] font-bold text-[#9E731A] tabular-nums">
                  {item.number}
                </span>
                <h3 className="mt-2 text-[16.5px] font-bold text-[#232427]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-[1.82] text-[#4E4F54]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. SHARED FOOTER — Identical to HomePage */}
      <BramFooter lang={lang} />
    </div>
  );
}

export default ContactPage;
