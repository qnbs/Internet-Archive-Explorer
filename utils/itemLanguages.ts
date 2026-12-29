import { escapeArchiveQueryLiteral } from './archiveQuery';

// ISO 639-1, 639-2/T and (where different) 639-2/B. Only identifiers are stored.
// Cross-check: https://www.loc.gov/standards/iso639-2/php/code_list.php
const pairs = `
aa:aar ab:abk ae:ave af:afr ak:aka am:amh an:arg ar:ara as:asm av:ava ay:aym az:aze
ba:bak be:bel bg:bul bh:bih bi:bis bm:bam bn:ben bo:bod:tib br:bre bs:bos
ca:cat ce:che ch:cha co:cos cr:cre cs:ces:cze cu:chu cv:chv cy:cym:wel
da:dan de:deu:ger dv:div dz:dzo
ee:ewe el:ell:gre en:eng eo:epo es:spa et:est eu:eus:baq
fa:fas:per ff:ful fi:fin fj:fij fo:fao fr:fra:fre fy:fry
ga:gle gd:gla gl:glg gn:grn gu:guj gv:glv
ha:hau he:heb hi:hin ho:hmo hr:hrv ht:hat hu:hun hy:hye:arm hz:her
ia:ina id:ind ie:ile ig:ibo ii:iii ik:ipk io:ido is:isl:ice it:ita iu:iku
ja:jpn jv:jav ka:kat:geo kg:kon ki:kik kj:kua kk:kaz kl:kal km:khm kn:kan
ko:kor kr:kau ks:kas ku:kur kv:kom kw:cor ky:kir
la:lat lb:ltz lg:lug li:lim ln:lin lo:lao lt:lit lu:lub lv:lav
mg:mlg mh:mah mi:mri:mao mk:mkd:mac ml:mal mn:mon mr:mar ms:msa:may mt:mlt my:mya:bur
na:nau nb:nob nd:nde ne:nep ng:ndo nl:nld:dut nn:nno no:nor nr:nbl nv:nav ny:nya
oc:oci oj:oji om:orm or:ori os:oss pa:pan pi:pli pl:pol ps:pus pt:por qu:que
rm:roh rn:run ro:ron:rum ru:rus rw:kin
sa:san sc:srd sd:snd se:sme sg:sag si:sin sk:slk:slo sl:slv sm:smo sn:sna
so:som sq:sqi:alb sr:srp ss:ssw st:sot su:sun sv:swe sw:swa
ta:tam te:tel tg:tgk th:tha ti:tir tk:tuk tl:tgl tn:tsn to:ton tr:tur ts:tso tt:tat tw:twi ty:tah
ug:uig uk:ukr ur:urd uz:uzb ve:ven vi:vie vo:vol wa:wln wo:wol xh:xho yi:yid yo:yor za:zha zh:zho:chi zu:zul
ang arc ast bar brx ceb ckb cop csb dsb egy enm fil fro gmh goh grc gsw haw hsb
lad lmo mai nds new non ota pap pms sco scn syc szl vec yue mul und zxx
`;

const legacy = new Map([
  ['ar', 'Arabic'],
  ['zh', 'Chinese'],
  ['nl', 'Dutch'],
  ['en', 'English'],
  ['fr', 'French'],
  ['de', 'German'],
  ['it', 'Italian'],
  ['ja', 'Japanese'],
  ['pt', 'Portuguese'],
  ['ru', 'Russian'],
  ['es', 'Spanish'],
  ['el', 'Greek'],
]);

// Common autonyms, also used to find the language while the interface stays in DE or EN.
// Keep this independent of locale negotiation and avoid constructing hundreds of Intl objects.
const autonyms = new Map([
  ['ar', 'العربية'],
  ['am', 'አማርኛ'],
  ['az', 'Azərbaycanca'],
  ['be', 'Беларуская'],
  ['bg', 'Български'],
  ['bn', 'বাংলা'],
  ['bo', 'བོད་སྐད་'],
  ['br', 'Brezhoneg'],
  ['bs', 'Bosanski'],
  ['ca', 'Català'],
  ['cs', 'Čeština'],
  ['cy', 'Cymraeg'],
  ['da', 'Dansk'],
  ['de', 'Deutsch'],
  ['el', 'Ελληνικά'],
  ['en', 'English'],
  ['eo', 'Esperanto'],
  ['es', 'Español'],
  ['et', 'Eesti'],
  ['eu', 'Euskara'],
  ['fa', 'فارسی'],
  ['fi', 'Suomi'],
  ['fr', 'Français'],
  ['ga', 'Gaeilge'],
  ['gd', 'Gàidhlig'],
  ['gl', 'Galego'],
  ['gu', 'ગુજરાતી'],
  ['he', 'עברית'],
  ['hi', 'हिन्दी'],
  ['hr', 'Hrvatski'],
  ['hu', 'Magyar'],
  ['hy', 'Հայերեն'],
  ['id', 'Bahasa Indonesia'],
  ['is', 'Íslenska'],
  ['it', 'Italiano'],
  ['ja', '日本語'],
  ['ka', 'ქართული'],
  ['kk', 'Қазақша'],
  ['km', 'ខ្មែរ'],
  ['kn', 'ಕನ್ನಡ'],
  ['ko', '한국어'],
  ['la', 'Latina'],
  ['lt', 'Lietuvių'],
  ['lv', 'Latviešu'],
  ['mk', 'Македонски'],
  ['ml', 'മലയാളം'],
  ['mn', 'Монгол'],
  ['mr', 'मराठी'],
  ['ms', 'Bahasa Melayu'],
  ['my', 'မြန်မာ'],
  ['nb', 'Norsk bokmål'],
  ['ne', 'नेपाली'],
  ['nl', 'Nederlands'],
  ['nn', 'Norsk nynorsk'],
  ['no', 'Norsk'],
  ['pa', 'ਪੰਜਾਬੀ'],
  ['pl', 'Polski'],
  ['pt', 'Português'],
  ['ro', 'Română'],
  ['ru', 'Русский'],
  ['sa', 'संस्कृतम्'],
  ['sk', 'Slovenčina'],
  ['sl', 'Slovenščina'],
  ['sq', 'Shqip'],
  ['sr', 'Српски'],
  ['sv', 'Svenska'],
  ['sw', 'Kiswahili'],
  ['ta', 'தமிழ்'],
  ['te', 'తెలుగు'],
  ['th', 'ไทย'],
  ['tr', 'Türkçe'],
  ['uk', 'Українська'],
  ['ur', 'اردو'],
  ['vi', 'Tiếng Việt'],
  ['yi', 'ייִדיש'],
  ['zh', '中文'],
  ['yue', '粵語'],
  ['gsw', 'Schwiizerdütsch'],
]);

const variants = new Map([
  ['zh', ['Chinese', '中文', '汉语', '漢語']],
  ['el', ['Modern Greek', 'Ελληνικά']],
  ['fa', ['Farsi', 'Persian']],
  ['ro', ['Romanian', 'Română']],
  ['tr', ['Turkish', 'Türkçe']],
  ['tl', ['Tagalog']],
  ['bh', ['Bihari languages']],
  ['syc', ['Classical Syriac', 'Syriac']],
]);

const overrides = new Map([
  ['aa', ['Afar', 'Afar']],
  ['ab', ['Abkhazian', 'Abchasisch']],
  ['ae', ['Avestan', 'Avestisch']],
  ['av', ['Avaric', 'Awarisch']],
  ['ba', ['Bashkir', 'Baschkirisch']],
  ['bi', ['Bislama', 'Bislama']],
  ['bo', ['Tibetan', 'Tibetisch']],
  ['ce', ['Chechen', 'Tschetschenisch']],
  ['ch', ['Chamorro', 'Chamorro']],
  ['cr', ['Cree', 'Cree']],
  ['cu', ['Church Slavic', 'Kirchenslawisch']],
  ['cv', ['Chuvash', 'Tschuwaschisch']],
  ['dz', ['Dzongkha', 'Dzongkha']],
  ['ff', ['Fula', 'Ful']],
  ['fj', ['Fijian', 'Fidschi']],
  ['gv', ['Manx', 'Manx']],
  ['ho', ['Hiri Motu', 'Hiri-Motu']],
  ['hz', ['Herero', 'Herero']],
  ['ie', ['Interlingue', 'Interlingue']],
  ['ik', ['Inupiaq', 'Inupiak']],
  ['io', ['Ido', 'Ido']],
  ['iu', ['Inuktitut', 'Inuktitut']],
  ['kg', ['Kongo', 'Kongolesisch']],
  ['ki', ['Kikuyu', 'Kikuyu']],
  ['kj', ['Kuanyama', 'Kwanyama']],
  ['kl', ['Kalaallisut', 'Grönländisch']],
  ['kr', ['Kanuri', 'Kanuri']],
  ['ks', ['Kashmiri', 'Kaschmiri']],
  ['kv', ['Komi', 'Komi']],
  ['kw', ['Cornish', 'Kornisch']],
  ['li', ['Limburgish', 'Limburgisch']],
  ['lu', ['Luba-Katanga', 'Luba-Katanga']],
  ['mh', ['Marshallese', 'Marschallesisch']],
  ['na', ['Nauru', 'Nauruisch']],
  ['nd', ['North Ndebele', 'Nord-Ndebele']],
  ['ng', ['Ndonga', 'Ndonga']],
  ['nr', ['South Ndebele', 'Süd-Ndebele']],
  ['nv', ['Navajo', 'Navajo']],
  ['oj', ['Ojibwa', 'Ojibwa']],
  ['os', ['Ossetic', 'Ossetisch']],
  ['pi', ['Pali', 'Pali']],
  ['rn', ['Rundi', 'Rundi']],
  ['sc', ['Sardinian', 'Sardisch']],
  ['se', ['Northern Sami', 'Nordsamisch']],
  ['sg', ['Sango', 'Sango']],
  ['ss', ['Swati', 'Swazi']],
  ['ty', ['Tahitian', 'Tahitisch']],
  ['ve', ['Venda', 'Venda']],
  ['vo', ['Volapük', 'Volapük']],
  ['za', ['Zhuang', 'Zhuang']],
  ['ang', ['Old English', 'Altenglisch']],
  ['arc', ['Aramaic', 'Aramäisch']],
  ['bar', ['Bavarian', 'Bairisch']],
  ['brx', ['Bodo', 'Bodo']],
  ['cop', ['Coptic', 'Koptisch']],
  ['csb', ['Kashubian', 'Kaschubisch']],
  ['dsb', ['Lower Sorbian', 'Niedersorbisch']],
  ['egy', ['Ancient Egyptian', 'Ägyptisch']],
  ['enm', ['Middle English', 'Mittelenglisch']],
  ['fro', ['Old French', 'Altfranzösisch']],
  ['gmh', ['Middle High German', 'Mittelhochdeutsch']],
  ['goh', ['Old High German', 'Althochdeutsch']],
  ['hsb', ['Upper Sorbian', 'Obersorbisch']],
  ['lad', ['Ladino', 'Ladino']],
  ['lmo', ['Lombard', 'Lombardisch']],
  ['new', ['Newari', 'Newari']],
  ['non', ['Old Norse', 'Altnordisch']],
  ['pap', ['Papiamento', 'Papiamento']],
  ['pms', ['Piedmontese', 'Piemontesisch']],
  ['sco', ['Scots', 'Schottisch']],
  ['scn', ['Sicilian', 'Sizilianisch']],
  ['szl', ['Silesian', 'Schlesisch']],
  ['vec', ['Venetian', 'Venetisch']],
  ['und', ['Undetermined', 'Unbestimmt']],
  ['tw', ['Twi', 'Twi']],
  ['ii', ['Sichuan Yi', 'Sichuan-Yi']],
  ['mul', ['Multiple languages', 'Mehrere Sprachen']],
  ['zxx', ['No linguistic content', 'Ohne sprachlichen Inhalt']],
  ['tl', ['Tagalog', 'Tagalog']],
  ['bh', ['Bihari languages', 'Bihari-Sprachen']],
  ['gsw', ['Swiss German', 'Schweizerdeutsch']],
  ['nds', ['Low German', 'Niederdeutsch']],
  ['grc', ['Ancient Greek', 'Altgriechisch']],
  ['syc', ['Classical Syriac', 'Klassisches Syrisch']],
  ['ota', ['Ottoman Turkish', 'Osmanisches Türkisch']],
]);

export type LanguageIdentifier = string;
export type DisplayLocale = string;

const unique = (values: LanguageIdentifier[]) => [...new Set(values.filter(Boolean))];

export const foldLanguage = (s: LanguageIdentifier): string =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC')
    .replace(/ß/g, 'ss')
    .trim();

const displayNamesCache = new Map<string, Intl.DisplayNames | undefined>();

function names(locale: DisplayLocale) {
  if (displayNamesCache.has(locale)) return displayNamesCache.get(locale);
  let instance: Intl.DisplayNames | undefined;
  try {
    instance = new Intl.DisplayNames([locale], { type: 'language', fallback: 'none' });
  } catch {
    instance = undefined;
  }
  displayNamesCache.set(locale, instance);
  return instance;
}

function lookup(display: Intl.DisplayNames | undefined, code: LanguageIdentifier): string {
  try {
    return display?.of(code) ?? '';
  } catch {
    return '';
  }
}

interface Entry {
  code: LanguageIdentifier;
  aliases: LanguageIdentifier[];
  value: LanguageIdentifier;
  native: string;
  de: string;
  en: string;
}

let directory: { entries: Entry[]; index: Map<string, Entry> } | undefined;

function catalog() {
  if (directory) return directory;
  const en = names('en');
  const de = names('de');
  const index = new Map<string, Entry>();
  const entries = pairs
    .trim()
    .split(/\s+/)
    .map((part) => {
      const codes = part.split(':');
      const code = codes[0];
      const override = overrides.get(code);
      const english = override?.[0] ?? legacy.get(code) ?? lookup(en, code);
      const german = override?.[1] ?? lookup(de, code);
      const native = autonyms.get(code) ?? '';
      // New choices use a stable identifier, independent of OS display-name data.
      const value = legacy.get(code) ?? code;
      const aliases = unique([
        value,
        ...codes,
        english,
        german,
        native,
        ...(variants.get(code) ?? []),
      ]);
      const entry = { code, aliases, value, native, de: german, en: english };
      for (const alias of aliases) {
        const key = alias.toLowerCase();
        if (!index.has(key)) index.set(key, entry);
      }
      return entry;
    });
  // A real machine code always wins over a localized homonym.
  for (const entry of entries) index.set(entry.code, entry);
  directory = { entries, index };
  return directory;
}

const entryFor = (value: LanguageIdentifier) =>
  catalog().index.get(value.trim().normalize('NFC').toLowerCase());

/** "de" for "German", "ger" and "Deutsch". */
export const languageCode = (value: LanguageIdentifier): string | undefined =>
  entryFor(value)?.code;

export function nameOfLanguage(value: LanguageIdentifier, locale: DisplayLocale): string {
  const entry = entryFor(value);
  if (!entry) {
    // Keep an unrecognized archive string intact. A regional tag must retain its scope.
    if (/^[a-z]{2,3}(?:[-_][a-z0-9]{2,8})*$/i.test(value)) {
      return lookup(names(locale), value.replace(/_/g, '-')) || value;
    }
    return value;
  }
  return (locale === 'de' ? entry.de : entry.en) || entry.en || value;
}

export function languageOptions(locale: DisplayLocale, chosen?: LanguageIdentifier) {
  const selected = chosen ? entryFor(chosen) : undefined;
  const options = catalog().entries.map((entry) => ({
    value: entry === selected && chosen ? chosen : entry.value,
    label: nameOfLanguage(entry.code, locale),
    native: entry.native,
    code: entry.code,
    keywords: entry.aliases.join(' '),
  }));
  if (chosen && !selected) {
    options.push({
      value: chosen,
      label: nameOfLanguage(chosen, locale),
      native: '',
      code: '',
      keywords: chosen,
    });
  }
  const collator = new Intl.Collator(locale, { sensitivity: 'base' });
  return options.sort((a, b) => collator.compare(a.label, b.label));
}

const CONTROL_AND_BIDI = /[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]+/gu;

const cleanLanguageToken = (raw: LanguageIdentifier): string =>
  raw.replace(CONTROL_AND_BIDI, ' ').trim();

const languageKey = (token: LanguageIdentifier): string =>
  entryFor(token)?.code ?? token.trim().toLowerCase().replace(/_/g, '-');

function splitLanguageSegment(segment: LanguageIdentifier): string[] {
  // A comma can be part of a name such as "Greek, Ancient".
  const split = segment.split(',').map((v) => cleanLanguageToken(v));
  if (split.length > 1 && split.every((v) => Boolean(entryFor(v)))) return split;
  const single = cleanLanguageToken(segment);
  return single ? [single] : [];
}

function extractStringTokens(value: unknown): string[] {
  if (typeof value !== 'string') return [];
  return value.split(/[;|]/).flatMap((segment) => splitLanguageSegment(segment));
}

/** Every way the archive writes a language, such as "German", "ger" and "de". */
export function languageVariants(raw?: LanguageIdentifier): string[] {
  const value = raw ? cleanLanguageToken(raw) : '';
  if (!value) return [];
  const entry = entryFor(value);
  const variants =
    entry?.aliases ??
    (/^[a-z]{2,3}[-_][a-z0-9_-]+$/i.test(value)
      ? unique([value, value.replace(/_/g, '-'), value.replace(/-/g, '_')])
      : [value]);
  return unique([...variants, value]);
}

export function languageClause(raw?: LanguageIdentifier): string | undefined {
  const literals = languageVariants(raw).map((part) => `"${escapeArchiveQueryLiteral(part)}"`);
  if (literals.length === 0) return undefined;
  return `language:(${literals.join(' OR ')})`;
}

export function itemLanguageValues(input: unknown): string[] {
  const values = Array.isArray(input) ? input : [input];
  const result = new Map<string, string>();
  for (const token of values.flatMap(extractStringTokens)) {
    const key = languageKey(token);
    if (!result.has(key)) result.set(key, token);
  }
  return [...result.values()];
}

export function languageWords(input: unknown): string[] {
  return itemLanguageValues(input).flatMap((token) => entryFor(token)?.aliases ?? [token]);
}

export function hasItemLanguage(input: unknown, chosen?: LanguageIdentifier): boolean {
  if (!chosen?.trim()) return true;
  const wanted = languageKey(chosen);
  return itemLanguageValues(input).some((token) => languageKey(token) === wanted);
}
