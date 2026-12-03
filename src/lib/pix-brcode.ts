export const RESERVED_SLUGS = new Set([
  'api',
  'app',
  'agendar',
  'dashboard',
  'contratar',
  'login',
  'cadastro',
  'sign-in',
  'sign-up',
  'painel',
]);

export function normalizeSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
}

function tlv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${id}${len}${value}`;
}

function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc <<= 1;
      }
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function generatePixCopyPaste(params: {
  pixKey: string;
  merchantName: string;
  amountCents: number;
  txid?: string;
}): string {
  const cleanName = params.merchantName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .slice(0, 25) || 'MARCAI';
  const amount = (params.amountCents / 100).toFixed(2);
  const gui = tlv('00', 'br.gov.bcb.pix');
  const key = tlv('01', params.pixKey.trim());
  const merchantAccount = tlv('26', `${gui}${key}`);
  const txid = tlv('05', (params.txid ?? 'MARCAI01').slice(0, 25));

  const payload =
    tlv('00', '01') +
    merchantAccount +
    tlv('52', '0000') +
    tlv('53', '986') +
    tlv('54', amount) +
    tlv('58', 'BR') +
    tlv('59', cleanName) +
    tlv('60', 'SAO PAULO') +
    tlv('62', txid) +
    '6304';

  return `${payload}${crc16(payload)}`;
}
