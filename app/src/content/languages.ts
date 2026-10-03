import type { Language, LangCode } from '../types';

// Home-language shares from Census 2022 (Stats SA, released 10 Oct 2023).
// Figures for smaller languages are approximate and should be refreshed from
// the official Stats SA tables before publication.
export const LANGUAGES: Language[] = [
  { code: 'zu', name: 'isiZulu', nativeName: 'isiZulu', family: 'Nguni', homePct: 24.4, pack: 'starter', greeting: 'Sawubona', color: '#b5432a' },
  { code: 'xh', name: 'isiXhosa', nativeName: 'isiXhosa', family: 'Nguni', homePct: 16.3, pack: 'starter', greeting: 'Molo', color: '#2f6f62' },
  { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans', family: 'West Germanic', homePct: 10.6, pack: 'starter', greeting: 'Hallo', color: '#a0662a' },
  { code: 'nso', name: 'Sepedi', nativeName: 'Sesotho sa Leboa', family: 'Sotho-Tswana', homePct: 10.0, pack: 'starter', greeting: 'Thobela', color: '#5b4a9e' },
  { code: 'tn', name: 'Setswana', nativeName: 'Setswana', family: 'Sotho-Tswana', homePct: 8.3, pack: 'starter', greeting: 'Dumela', color: '#2c6aa0' },
  { code: 'st', name: 'Sesotho', nativeName: 'Sesotho', family: 'Sotho-Tswana', homePct: 7.8, pack: 'starter', greeting: 'Dumela', color: '#7a6a1c' },
  { code: 'ts', name: 'Xitsonga', nativeName: 'Xitsonga', family: 'Tswa-Ronga', homePct: 4.7, pack: 'wanted', greeting: 'Avuxeni', color: '#c06a14' },
  { code: 'ss', name: 'siSwati', nativeName: 'siSwati', family: 'Nguni', homePct: 2.8, pack: 'wanted', greeting: 'Sawubona', color: '#3f7f2f' },
  { code: 've', name: 'Tshivenda', nativeName: 'Tshivenḓa', family: 'Venda', homePct: 2.5, pack: 'wanted', greeting: 'Ndaa / Aa', color: '#8c2f5c' },
  { code: 'nr', name: 'isiNdebele', nativeName: 'isiNdebele', family: 'Nguni', homePct: 1.7, pack: 'wanted', greeting: 'Lotjhani', color: '#1f5e8c' },
  { code: 'en', name: 'English', nativeName: 'English', family: 'West Germanic', homePct: 8.7, pack: 'wanted', greeting: 'Hello', color: '#555555' },
  { code: 'sasl', name: 'SA Sign Language', nativeName: 'SASL', family: 'Sign language', homePct: 0.02, pack: 'wanted', greeting: '👋', color: '#376b6b' },
];

export const LANG_BY_CODE: Record<LangCode, Language> = Object.fromEntries(
  LANGUAGES.map((l) => [l.code, l]),
) as Record<LangCode, Language>;

export const STARTER_LANGS = LANGUAGES.filter((l) => l.pack === 'starter');

export function langName(code: LangCode): string {
  return LANG_BY_CODE[code]?.name ?? code;
}
