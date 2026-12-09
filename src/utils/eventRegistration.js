const CLOSED_EVENT_STATUSES = ['LIVE', 'SCORING_REVIEW', 'PUBLISHED', 'ARCHIVED'];

/**
 * Ekstrak angka kuota maksimal tim dari angka atau teks (mis. "35" atau "35 Tim" -> 35).
 * Mengembalikan null jika kosong atau <= 0 (tanpa batas).
 */
export function parseQuotaNumber(rawQuota) {
  if (rawQuota === null || rawQuota === undefined || rawQuota === '') return null;
  if (typeof rawQuota === 'number') {
    return Number.isFinite(rawQuota) && rawQuota > 0 ? Math.floor(rawQuota) : null;
  }
  const match = String(rawQuota).match(/\d+/);
  if (!match) return null;
  const num = parseInt(match[0], 10);
  return Number.isFinite(num) && num > 0 ? num : null;
}

/**
 * Ambil string tanggal YYYY-MM-DD dari ISO string / Date untuk <input type="date">.
 */
export function toDateInputValue(rawDate) {
  if (!rawDate) return '';
  const str = String(rawDate).trim();
  const ymdMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (ymdMatch) return ymdMatch[1];
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return '';
  const yyyy = parsed.getFullYear();
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const dd = String(parsed.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Hitung akhir hari batas pendaftaran (23:59:59.999 WIB / +07:00).
 */
export function getDeadlineEndDate(rawDeadline) {
  const ymd = toDateInputValue(rawDeadline);
  if (!ymd) return null;
  const parsed = new Date(`${ymd}T23:59:59.999+07:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Format tanggal batas pendaftaran untuk tampilan publik/peserta (mis. "1 Nov 2026").
 */
export function formatDeadlineShort(rawDeadline) {
  const ymd = toDateInputValue(rawDeadline);
  if (!ymd) return '';
  const parsed = new Date(`${ymd}T12:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Evaluasi status kuota & batas waktu pendaftaran event di frontend.
 */
export function evaluateEventRegistration(event = {}, nowDate = new Date()) {
  const registeredCount = Number(
    event.totalParticipantsCount ?? event._count?.participants ?? 0
  );
  const maxQuota = parseQuotaNumber(event.maxQuota ?? event.quota);
  const deadlineEnd = getDeadlineEndDate(event.registrationDeadline);
  const deadlineLabel = formatDeadlineShort(event.registrationDeadline);

  const isStatusClosed = CLOSED_EVENT_STATUSES.includes(event.status);
  const isQuotaFull = maxQuota !== null && registeredCount >= maxQuota;
  const isDeadlinePassed = Boolean(deadlineEnd && nowDate.getTime() > deadlineEnd.getTime());
  const remainingSlots = maxQuota !== null ? Math.max(0, maxQuota - registeredCount) : null;
  const isRegistrationClosed = isStatusClosed || isQuotaFull || isDeadlinePassed;

  let closeReason = null;
  let closeButtonText = null;
  if (isStatusClosed) {
    closeReason = 'STATUS_CLOSED';
    closeButtonText = 'Pendaftaran Ditutup';
  } else if (isQuotaFull) {
    closeReason = 'QUOTA_FULL';
    closeButtonText = `Kuota Penuh (${registeredCount}/${maxQuota} Tim)`;
  } else if (isDeadlinePassed) {
    closeReason = 'DEADLINE_PASSED';
    closeButtonText = 'Batas Pendaftaran Berakhir';
  }

  return {
    registeredCount,
    maxQuota,
    remainingSlots,
    deadlineLabel,
    isStatusClosed,
    isQuotaFull,
    isDeadlinePassed,
    isRegistrationClosed,
    closeReason,
    closeButtonText,
  };
}

