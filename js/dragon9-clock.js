/**
 * Dragon 9 Temporal & Harmonic Framework
 * 1,440-minute solar day = 26 x 54-minute hours + twin 18-minute Apex windows
 * Morning block: 00:09 - 11:51 (Hours 01..13)
 * Midday Apex:   11:51 - 12:09 (18m)
 * Evening block: 12:09 - 23:51 (Hours 14..26)
 * Midnight Apex: 23:51 - 00:09 (18m)
 */

export function getDragon9Time(date = new Date()) {
  const totalSec =
    date.getHours() * 3600 +
    date.getMinutes() * 60 +
    date.getSeconds() +
    date.getMilliseconds() / 1000;
  const totalMin = totalSec / 60;

  if (totalMin >= 1431 || totalMin < 9) {
    const apexElapsed = totalMin >= 1431 ? totalMin - 1431 : totalMin + 9;
    const m = Math.floor(apexElapsed);
    const s = Math.floor((apexElapsed - m) * 60);
    return {
      isApex: true,
      apexName: 'MIDNIGHT APEX',
      hour: 0,
      minute: m,
      second: s,
      progress: apexElapsed / 18,
      label: `APEX 00 · ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}/18' · 432Hz`,
      shortLabel: `APEX · ${String(m).padStart(2, '0')}'/18'`,
    };
  }

  if (totalMin >= 711 && totalMin < 729) {
    const apexElapsed = totalMin - 711;
    const m = Math.floor(apexElapsed);
    const s = Math.floor((apexElapsed - m) * 60);
    return {
      isApex: true,
      apexName: 'MIDDAY APEX',
      hour: 13.5,
      minute: m,
      second: s,
      progress: apexElapsed / 18,
      label: `APEX 12 · ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}/18' · 528Hz`,
      shortLabel: `APEX · ${String(m).padStart(2, '0')}'/18'`,
    };
  }

  let blockMin;
  let hourOffset;
  if (totalMin < 711) {
    blockMin = totalMin - 9;
    hourOffset = 1;
  } else {
    blockMin = totalMin - 729;
    hourOffset = 14;
  }

  const slotIdx = Math.floor(blockMin / 54);
  const hour = hourOffset + slotIdx;
  const minInHour = blockMin - slotIdx * 54;
  const m = Math.floor(minInHour);
  const s = Math.floor((minInHour - m) * 60);

  return {
    isApex: false,
    apexName: null,
    hour,
    minute: m,
    second: s,
    progress: minInHour / 54,
    label: `D9 H${String(hour).padStart(2, '0')} · ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}/54' · 432Hz`,
    shortLabel: `D9 H${String(hour).padStart(2, '0')}:${String(m).padStart(2, '0')}'`,
  };
}
