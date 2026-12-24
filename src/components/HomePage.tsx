import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { HOME_CONTENT, type HomeLang } from '../data/homeContent';
import type { BookingPresetPayload } from './BookingModal';

export interface HomePageProps {
  lang: HomeLang;
  onOpenBooking: (preset?: BookingPresetPayload) => void;
  onNavigateCars: () => void;
  onNavigateOffers: () => void;
  onNavigateContact: () => void;
}

export function HomePage({
  lang,
  onOpenBooking,
  onNavigateCars,
  onNavigateOffers,
  onNavigateContact,
}: HomePageProps) {
  const t = HOME_CONTENT[lang];
  const isArabic = lang === 'ar';
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;

  const [footerLogoError, setFooterLogoError] = useState(false);

  const gatewayHandlers = {
    suites: onNavigateCars,
    location: onNavigateOffers,
    contact: onNavigateContact,
  };

  return (
    <div
      id="home-page"
      dir={t.dir}
      className="w-full overflow-x-clip bg-white text-[#232427]"
      style={{
        fontFamily: isArabic
          ? '"Cairo", system-ui, -apple-system, sans-serif'
          : '"Inter", system-ui, -apple-system, sans-serif',
      }}
    >
      {/* 1. TYPOGRAPHIC HERO — Pure white canvas, generous viewport margins */}
      <section className="bg-white px-4 pt-10 pb-8 sm:px-6 sm:pt-14 sm:pb-10 md:pt-18 lg:px-8 lg:pt-20">
        <div className="mx-auto max-w-[1140px]">
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <p className="text-[13px] font-semibold tracking-wide text-[#8F6309] sm:text-[13.5px]">
              {t.hero.locationLine}
            </p>

            <h1
              className="mt-4 font-bold tracking-tight text-[#232427]"
              style={{
                fontSize: 'clamp(2.05rem, 4.2vw, 3.55rem)',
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

            <p className="mt-6 max-w-[58ch] text-[15px] leading-[1.9] text-[#4E4F54] sm:text-[16.5px] md:text-[17px]">
              {t.hero.description}
            </p>

            {/* Primary & Secondary Actions — Distinct thicker borders */}
            <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:mt-9 sm:w-auto sm:flex-row sm:items-center sm:gap-4">
              <button
                type="button"
                onClick={() => onOpenBooking()}
                className="inline-flex min-h-[48px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-[#8F6309] bg-[linear-gradient(180deg,#E6BF5A_0%,#C89119_55%,#A27008_100%)] px-7 py-2.5 text-[14.5px] font-bold text-[#1B1B1D] shadow-[0_8px_20px_-8px_rgba(166,114,10,0.44)] transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3A3B3F]"
              >
                <span>{t.hero.primaryCta}</span>
                <DirectionalArrow className="h-4 w-4 shrink-0" strokeWidth={2.4} />
              </button>

              <button
                type="button"
                onClick={onNavigateCars}
                className="inline-flex min-h-[48px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-full border-2 border-[#3A3B3F] bg-white px-7 py-2.5 text-[14.5px] font-bold text-[#232427] transition-colors duration-150 hover:bg-[#FAF9F6] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BD7F01]"
              >
                {t.hero.secondaryCta}
              </button>
            </div>
          </div>

          {/* 2. QUIET FACTS STRIP — Inset container, crisp thicker dividers */}
          <div className="mt-12 grid grid-cols-2 border-y-2 border-[#C6C0B4] sm:mt-16 md:grid-cols-4 lg:mt-20">
            {t.facts.map((fact, idx) => (
              <div
                key={fact.value}
                className={`py-5 text-center sm:py-6 md:text-start ${
                  idx % 2 === 1 ? 'border-s-2 border-[#C6C0B4] ps-4 sm:ps-6' : 'pe-4 sm:pe-6'
                } ${idx >= 2 ? 'border-t-2 border-[#C6C0B4] md:border-t-0' : ''} ${
                  idx > 0 ? 'md:border-s-2 md:border-[#C6C0B4] md:ps-6' : 'md:ps-0'
                } ${idx < 3 ? 'md:pe-6' : 'md:pe-0'}`}
              >
                <p className="text-[18px] font-bold tracking-tight text-[#232427] tabular-nums sm:text-[21px]">
                  {fact.value}
                </p>
                <p className="mt-1 text-[12.5px] leading-snug text-[#5D5E64] sm:text-[13.5px]">
                  {fact.label}
                </p>
              </div>
            ))}
          </div>

          {/* 3. REAL AMENITIES — Full-width balanced 3-column layout */}
          <div className="mt-12 pb-6 sm:mt-14 lg:mt-16 lg:pb-8">
            <div className="max-w-2xl">
              <p className="text-[13px] font-semibold tracking-wide text-[#8F6309]">
                {t.amenitiesSection.kicker}
              </p>
              <h2
                className="mt-1.5 font-bold tracking-tight text-[#232427]"
                style={{
                  fontSize: 'clamp(1.4rem, 2.4vw, 2rem)',
                  lineHeight: isArabic ? 1.32 : 1.2,
                  textWrap: 'balance',
                }}
              >
                {t.amenitiesSection.heading}
              </h2>
            </div>

            <div className="mt-6 grid grid-cols-1 border-y-2 border-[#C6C0B4] md:grid-cols-3">
              {t.amenitiesSection.items.map((item, idx) => (
                <div
                  key={item.number}
                  className={`py-6 md:py-7 ${
                    idx > 0
                      ? 'border-t-2 border-[#C6C0B4] md:border-t-0 md:border-s-2 md:ps-7'
                      : 'md:ps-0'
                  } ${idx < t.amenitiesSection.items.length - 1 ? 'md:pe-7' : 'md:pe-0'}`}
                >
                  <span className="text-[13.5px] font-bold text-[#9E731A] tabular-nums">
                    {item.number}
                  </span>
                  <h3 className="mt-2 text-[17px] font-bold text-[#232427]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.85] text-[#4E4F54]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. SITE DIRECTORY BAND — Inset rounded architectural container */}
      <section className="bg-white px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <div className="mx-auto max-w-[1140px] rounded-2xl border-2 border-[#C6C0B4] bg-[#FAF9F6] px-5 py-8 sm:rounded-3xl sm:px-9 sm:py-10 lg:px-12 lg:py-12">
          <p className="pb-4 text-[13px] font-bold tracking-wide text-[#5D5E64]">
            {t.gatewaySection.heading}
          </p>
          <div className="divide-y-2 divide-[#C6C0B4] border-y-2 border-[#C6C0B4]">
            {t.gatewaySection.items.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={gatewayHandlers[item.key]}
                className="group flex min-h-[76px] w-full cursor-pointer items-center justify-between gap-4 py-5 text-start transition-colors duration-150 hover:bg-white/80 sm:px-3"
              >
                <div className="flex items-start gap-4">
                  <span className="pt-0.5 text-[13.5px] font-bold text-[#9E731A] tabular-nums">
                    {item.number}
                  </span>
                  <div>
                    <h3 className="text-[16.5px] font-bold text-[#232427] transition-colors group-hover:text-[#8F6309] sm:text-[18px]">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-[13.5px] leading-relaxed text-[#5A5B61] sm:text-[14px]">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <DirectionalArrow
                  className="h-5 w-5 shrink-0 text-[#3A3B3F] transition-transform duration-150 group-hover:text-[#8F6309] rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1"
                  strokeWidth={2}
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FOOTER — Inset thicker top divider, enlarged official Bram logo, exact 2027 copyright */}
      <footer className="bg-white px-4 pt-6 pb-28 sm:px-6 sm:pt-8 sm:pb-32 lg:px-8">
        <div className="mx-auto flex max-w-[1140px] flex-col items-center border-t-2 border-[#C6C0B4] pt-10 text-center sm:pt-12">
          {!footerLogoError ? (
            <img
              src="/assets/aistudio/image_21a0227c.png"
              alt="Bram Hotel & Suites"
              referrerPolicy="no-referrer"
              onError={() => setFooterLogoError(true)}
              className="h-auto w-[184px] object-contain select-none sm:w-[220px] md:w-[248px]"
            />
          ) : (
            <span className="text-xl font-bold text-[#232427]">
              برام للشقق الفندقية
            </span>
          )}

          <p className="mt-3.5 max-w-md text-[13.5px] leading-[1.85] text-[#55565C]">
            {t.footer.about}
          </p>

          <div className="mt-6 w-full max-w-md border-t-2 border-[#C6C0B4] pt-4 text-[12.5px] font-semibold text-[#535459] tabular-nums">
            {t.footer.copyright}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;
