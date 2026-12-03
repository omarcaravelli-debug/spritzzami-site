import { useState, useEffect } from 'react';
import SectionHeading from './SectionHeading';
import Reveal from './Reveal';
import { siteConfig } from '../config';
import {
  upcomingConfig,
  formatVolumeNumber,
  formatHoursRange,
  formatCompactItalianDate,
  parseItalyDateTime,
} from '../data/upcoming';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getTimeLeft(target: Date | null): TimeLeft | null {
  if (!target) return null;
  const diff = target.getTime() - Date.now();
  if (diff <= 0) return null;
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="font-display text-4xl tabular-nums text-white sm:text-6xl lg:text-7xl">
        {String(value).padStart(2, '0')}
      </span>
      <span className="mt-1 font-mono text-[9px] uppercase tracking-widest text-white/60 sm:text-[11px]">
        {label}
      </span>
    </div>
  );
}

function renderHighlightedTitle(venue: string) {
  const words = venue.trim().split(/\s+/);
  if (words.length <= 1) {
    return <span className="text-[#ff5c00]">{venue}</span>;
  }
  const lead = words.slice(0, -1).join(' ');
  const last = words[words.length - 1];
  return (
    <>
      {lead} <span className="text-[#ff5c00]">{last}</span>
    </>
  );
}

export default function UpcomingEvents() {
  const isActive = upcomingConfig.active;
  const volLabel = formatVolumeNumber(upcomingConfig.volume);
  const hoursRange = formatHoursRange(upcomingConfig.startTime, upcomingConfig.endTime);
  const targetDate =
    isActive && upcomingConfig.date
      ? parseItalyDateTime(upcomingConfig.date, upcomingConfig.startTime || '19:00')
      : null;

  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(() => getTimeLeft(targetDate));

  useEffect(() => {
    if (!targetDate) {
      setTimeLeft(null);
      return;
    }
    setTimeLeft(getTimeLeft(targetDate));
    const id = setInterval(() => setTimeLeft(getTimeLeft(targetDate)), 1000);
    return () => clearInterval(id);
  }, [upcomingConfig.date, upcomingConfig.startTime]);

  const hasDate = Boolean(targetDate);
  const isLive = hasDate && timeLeft === null;

  const headerBadge = !isActive
    ? `VOLUME ${volLabel} · STAY TUNED`
    : upcomingConfig.date
      ? `VOLUME ${volLabel} · ${formatCompactItalianDate(upcomingConfig.date, true)}`
      : `VOLUME ${volLabel} · ${upcomingConfig.city.toUpperCase()}`;

  const dateTimeText = upcomingConfig.date
    ? `${formatCompactItalianDate(upcomingConfig.date)}${hoursRange ? ` · ${hoursRange}` : ''}`
    : hoursRange
      ? `${hoursRange} · DATA IN ARRIVO`
      : 'IN ARRIVO A BREVE';

  const fullAddress = `${upcomingConfig.address}, ${upcomingConfig.city}`;

  return (
    <section
      id="eventi"
      className={
        isActive
          ? 'relative flex flex-col justify-center px-3 pt-20 pb-12 sm:px-8 sm:pt-24 sm:pb-20'
          : 'relative flex flex-col justify-center border-t-2 border-line px-3 py-12 sm:px-8 sm:py-20'
      }
      style={{
        backgroundImage: `
          linear-gradient(to right, rgba(0, 0, 0, 0.08) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(0, 0, 0, 0.08) 1px, transparent 1px)
        `,
        backgroundSize: '32px 32px',
      }}
    >
      <div className="mx-auto w-full max-w-7xl">
        <SectionHeading
          index={isActive ? '01' : '02'}
          kicker={isActive ? 'Prossimo appuntamento' : 'Top Secret'}
          title="PROSSIMI EVENTI"
        />

        {/* Big Brutalist Box */}
        <Reveal>
          <div className="relative overflow-hidden rounded-lg border-2 border-white/30 bg-[#141414] p-4 text-white shadow-2xl sm:p-8 lg:p-12">
            {/* Header bar */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3 font-mono text-[11px] uppercase tracking-wider text-white/70 sm:mb-8 sm:pb-4 sm:text-xs sm:tracking-widest">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5 sm:h-3 sm:w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff5c00] opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#ff5c00] sm:h-3 sm:w-3" />
                </span>
                <span className="font-bold text-[#ff5c00]">
                  {!isActive
                    ? 'STATUS: IN PREPARAZIONE'
                    : isLive
                      ? 'STATUS: LIVE NOW 🔥'
                      : 'STATUS: CONFERMATO'}
                </span>
              </div>
              <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] text-white/80 sm:px-2.5 sm:py-1 sm:text-[11px]">
                {headerBadge}
              </span>
            </div>

            <div className="grid items-center gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12">
              <div>
                <h3 className="font-display text-4xl uppercase tracking-wider text-white sm:text-6xl lg:text-7xl leading-[0.95]">
                  {isActive ? (
                    renderHighlightedTitle(upcomingConfig.venue)
                  ) : (
                    <>
                      WORK IN <br />
                      <span className="text-[#ff5c00]">PROGRESS</span>
                    </>
                  )}
                </h3>

                <p className="mt-4 max-w-xl font-body text-sm text-white/80 sm:mt-5 sm:text-lg">
                  {isActive
                    ? upcomingConfig.description ||
                      `Nuova tappa per il polpo Spritzzami: ci vediamo da ${upcomingConfig.venue} a ${upcomingConfig.city}.`
                    : 'Stiamo cucinando una nuova location per il prossimo round.'}
                </p>

                {/* Schede informative */}
                <div className="mt-6 grid grid-cols-2 gap-2 font-mono text-[11px] sm:mt-8 sm:gap-4 sm:text-sm">
                  <div className="rounded border border-white/15 bg-black/40 p-2.5 sm:p-4 backdrop-blur-sm">
                    <div className="text-[9px] uppercase tracking-wider text-white/50 sm:text-xs sm:tracking-widest">
                      Location
                    </div>
                    <div className="mt-1 flex items-center gap-1 font-bold uppercase tracking-wider text-white sm:gap-1.5">
                      {isActive ? upcomingConfig.venue : '[TOP SECRET]'}
                    </div>
                  </div>
                  <div className="rounded border border-white/15 bg-black/40 p-2.5 sm:p-4 backdrop-blur-sm">
                    <div className="text-[9px] uppercase tracking-wider text-white/50 sm:text-xs sm:tracking-widest">
                      Data & Ora
                    </div>
                    <div className="mt-1 flex items-center gap-1 font-bold uppercase tracking-wider text-[#ff5c00] sm:gap-1.5">
                      {isActive ? dateTimeText : 'IN ARRIVO A BREVE'}
                    </div>
                  </div>
                  <div className="rounded border border-white/15 bg-black/40 p-2.5 sm:p-4 backdrop-blur-sm">
                    <div className="text-[9px] uppercase tracking-wider text-white/50 sm:text-xs sm:tracking-widest">
                      {isActive ? 'Indirizzo' : 'Line-up'}
                    </div>
                    <div className="mt-1 flex items-center gap-1 font-bold uppercase tracking-wider text-white sm:gap-1.5">
                      {isActive ? fullAddress : 'SECRET GUESTS'}
                    </div>
                  </div>
                  <div className="rounded border border-white/15 bg-black/40 p-2.5 sm:p-4 backdrop-blur-sm">
                    <div className="text-[9px] uppercase tracking-wider text-white/50 sm:text-xs sm:tracking-widest">
                      Ingresso
                    </div>
                    <div className="mt-1 flex items-center gap-1 font-bold tracking-wider text-white sm:gap-1.5">
                      FREE ENTRY
                    </div>
                  </div>
                </div>

                {/* Bottoni di azione */}
                <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8 sm:gap-4">
                  {isActive ? (
                    <>
                      <a
                        href={siteConfig.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-sm border-2 border-white bg-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#ff5c00] transition-colors hover:bg-transparent hover:text-white sm:w-auto sm:text-sm"
                      >
                        <span>Info su Instagram ↗</span>
                      </a>
                      <a
                        href="#contatti"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-sm border-2 border-white/40 px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:border-white hover:bg-white hover:text-[#ff5c00] sm:w-auto sm:text-sm"
                      >
                        <span>Proponi location ↓</span>
                      </a>
                    </>
                  ) : (
                    <a
                      href="#contatti"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-sm border-2 border-white bg-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#ff5c00] transition-colors hover:bg-transparent hover:text-white sm:w-auto sm:text-sm"
                    >
                      <span>Proponi la tua location ↓</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Lato destro: Countdown o Tentacolo */}
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-white/20 bg-black/30 p-6 text-center sm:p-10">
                {isActive && hasDate ? (
                  isLive ? (
                    <>
                      <div className="mb-4 font-display text-4xl uppercase tracking-wider text-[#ff5c00] sm:text-5xl animate-pulse">
                        È ORA! 🎉
                      </div>
                      <p className="font-mono text-sm text-white/80">
                        La serata è iniziata — ci vediamo da {upcomingConfig.venue}!
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="mb-5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/60 sm:text-xs">
                        Countdown al Vol. {volLabel}
                      </div>

                      <div className="flex items-center gap-3 sm:gap-5">
                        <CountdownUnit value={timeLeft ? timeLeft.days : 0} label="Giorni" />
                        <span className="font-display text-3xl text-white/30 sm:text-5xl">:</span>
                        <CountdownUnit value={timeLeft ? timeLeft.hours : 0} label="Ore" />
                        <span className="font-display text-3xl text-white/30 sm:text-5xl">:</span>
                        <CountdownUnit value={timeLeft ? timeLeft.minutes : 0} label="Min" />
                        <span className="font-display text-3xl text-white/30 sm:text-5xl">:</span>
                        <CountdownUnit value={timeLeft ? timeLeft.seconds : 0} label="Sec" />
                      </div>

                      <div className="mt-6 flex items-center gap-2 font-mono text-[11px] text-[#ff5c00]">
                        <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#ff5c00]" />
                        <span>
                          {formatCompactItalianDate(upcomingConfig.date!)}
                          {hoursRange ? ` · ${hoursRange}` : ''} · {fullAddress}
                        </span>
                      </div>
                    </>
                  )
                ) : (
                  <>
                    <div className="relative mb-6 flex items-center justify-center">
                      <img
                        src="/tentacolo.png"
                        alt="Spritzzami in arrivo"
                        width={208}
                        height={208}
                        loading="lazy"
                        decoding="async"
                        className="h-40 w-auto object-contain opacity-90 drop-shadow-[0_0_25px_rgba(255,92,0,0.6)] sm:h-52"
                      />
                    </div>

                    <div className="font-mono text-xs uppercase tracking-[0.2em] text-white/60">
                      Operazione Vol. {volLabel}
                    </div>
                    <p className="mt-2 font-mono text-xs text-white/80">
                      {isActive
                        ? 'La data ufficiale e tutti i dettagli verranno annunciati sulle nostre storie IG.'
                        : 'Gli annunci ufficiali verranno rilasciati prima sulle nostre storie IG.'}
                    </p>

                    <div className="mt-6 flex items-center gap-2 font-mono text-[11px] text-[#ff5c00]">
                      <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#ff5c00]" />
                      <span>
                        {isActive
                          ? `${fullAddress}${hoursRange ? ` · ${hoursRange}` : ''}`
                          : 'Aggiornamenti in arrivo'}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
