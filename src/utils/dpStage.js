export const STAGE_DP_CODES = ['STAGE_PERFORMANCE', 'STAGE_PBB', 'STAGE_VARFOR'];

export function isStageDpCode(code) {
  return STAGE_DP_CODES.includes(String(code || '').toUpperCase().trim());
}

export function isStageDpMeta(dp, fallbackOrder = null, totalDps = null) {
  if (!dp && fallbackOrder == null) return false;
  if (dp?.isStagePos) return true;
  if (isStageDpCode(dp?.code)) return true;
  const clean = String(dp?.name || '').toLowerCase();
  if (clean.includes('panggung') || clean.includes('arena') || clean.includes('lapangan')) return true;
  if (fallbackOrder != null && totalDps != null && Number(fallbackOrder) === Number(totalDps)) {
    return true;
  }
  return false;
}

export function getStageShortLabel(code, fallback = 'Panggung Utama') {
  const upper = String(code || '').toUpperCase().trim();
  if (upper === 'STAGE_PBB') return 'Panggung PBB';
  if (upper === 'STAGE_VARFOR') return 'Panggung Varfor';
  if (upper === 'STAGE_PERFORMANCE') return 'Panggung Utama';
  return fallback;
}

