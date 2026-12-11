/**
 * Multi-Country Car Plate Visualizer (app.js)
 * Supports Nepal, Egypt, Iran, Bangladesh, and Myanmar as separate tabs.
 *
 * Security Notes (Mandatory Secure Web Skills):
 * - All user inputs are validated against a strict allow-list and capped at 50 chars.
 * - DOM manipulation exclusively uses safe APIs (createElement, textContent, replaceChildren).
 *   Zero usage of innerHTML, outerHTML, document.write, or insertAdjacentHTML.
 * - TODO(security): Backend authentication, session cookies, CSRF tokens, SQL queries,
 *   and file upload scanning are N/A for this static client-side-only web tool.
 */

(function () {
  'use strict';

  const MAX_INPUT_LENGTH = 50;
  const ALLOWED_INPUT_REGEX = /^[A-Za-z0-9\s.\-/'\u0900-\u097F\u0600-\u06FF\u0750-\u077F\u0980-\u09FF\u1000-\u109FÑñ]*$/;
  const DISALLOWED_INPUT_REGEX = /[^A-Za-z0-9\s.\-/'\u0900-\u097F\u0600-\u06FF\u0750-\u077F\u0980-\u09FF\u1000-\u109FÑñ]/g;

  // =========================================================
  // DIGIT MAPS (ALL 5 SCRIPTS)
  // =========================================================
  const DIGIT_MAPS = {
    nepal: {
      '0': '०', '1': '१', '2': '२', '3': '३', '4': '४',
      '5': '५', '6': '६', '7': '७', '8': '८', '9': '९'
    },
    egypt: {
      '0': '٠', '1': '١', '2': '٢', '3': '٣', '4': '٤',
      '5': '٥', '6': '٦', '7': '٧', '8': '٨', '9': '٩'
    },
    iran: {
      '0': '۰', '1': '۱', '2': '۲', '3': '۳', '4': '۴',
      '5': '۵', '6': '۶', '7': '۷', '8': '۸', '9': '۹'
    },
    bangladesh: {
      '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
      '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯'
    },
    myanmar: {
      '0': '၀', '1': '၁', '2': '၂', '3': '၃', '4': '၄',
      '5': '၅', '6': '၆', '7': '၇', '8': '၈', '9': '၉'
    }
  };

  const NATIVE_TO_ASCII_DIGIT = {};
  Object.keys(DIGIT_MAPS).forEach(function (countryKey) {
    const map = DIGIT_MAPS[countryKey];
    Object.keys(map).forEach(function (ascii) {
      NATIVE_TO_ASCII_DIGIT[map[ascii]] = ascii;
    });
  });

  function convertDigits(str, countryKey) {
    const map = DIGIT_MAPS[countryKey] || DIGIT_MAPS.nepal;
    let out = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      out += map[ch] ? map[ch] : ch;
    }
    return out;
  }

  function normalizeDigitsToAscii(str) {
    let out = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      out += NATIVE_TO_ASCII_DIGIT[ch] ? NATIVE_TO_ASCII_DIGIT[ch] : ch;
    }
    return out;
  }

  // =========================================================
  // COUNTRY 1: NEPAL DATA & PARSER
  // =========================================================
  const NEPAL_ZONES = {
    ME: { code: 'ME', native: 'मे', name: 'Mechi' },
    KO: { code: 'KO', native: 'को', name: 'Kosi' },
    SA: { code: 'SA', native: 'स', name: 'Sagarmatha' },
    JA: { code: 'JA', native: 'ज', name: 'Janakpur' },
    BA: { code: 'BA', native: 'बा', name: 'Bagmati' },
    NA: { code: 'NA', native: 'ना', name: 'Narayani' },
    GA: { code: 'GA', native: 'ग', name: 'Gandaki' },
    LU: { code: 'LU', native: 'लु', name: 'Lumbini' },
    DH: { code: 'DH', native: 'ध', name: 'Dhawalagiri' },
    RA: { code: 'RA', native: 'रा', name: 'Rapti' },
    BHE: { code: 'BHE', native: 'भे', name: 'Bheri' },
    KA: { code: 'KA', native: 'क', name: 'Karnali' },
    SE: { code: 'SE', native: 'से', name: 'Seti' },
    MA: { code: 'MA', native: 'म', name: 'Mahakali' }
  };

  const NEPAL_ZONE_ALIASES = {
    ME: 'ME', MECHI: 'ME',
    KO: 'KO', KOSI: 'KO', KOSHI: 'KO',
    SA: 'SA', SAGARMATHA: 'SA',
    JA: 'JA', JANAKPUR: 'JA',
    BA: 'BA', BAA: 'BA', BAGMATI: 'BA',
    NA: 'NA', NAA: 'NA', NARAYANI: 'NA',
    GA: 'GA', GANDAKI: 'GA',
    LU: 'LU', LUMBINI: 'LU',
    DH: 'DH', DHA: 'DH', DHAULAGIRI: 'DH', DHAWALAGIRI: 'DH',
    RA: 'RA', RAA: 'RA', RAPTI: 'RA',
    BHE: 'BHE', VE: 'BHE', BHERI: 'BHE',
    KA: 'KA', KARNALI: 'KA',
    SE: 'SE', SETI: 'SE',
    MA: 'MA', MAHAKALI: 'MA',
    'मे': 'ME', 'को': 'KO', 'स': 'SA', 'ज': 'JA', 'बा': 'BA',
    'ना': 'NA', 'ग': 'GA', 'लु': 'LU', 'ध': 'DH', 'रा': 'RA',
    'भे': 'BHE', 'क': 'KA', 'से': 'SE', 'म': 'MA'
  };

  const NEPAL_CATEGORIES = {
    KA: { code: 'KA', native: 'क', plateType: 'private', desc: 'Private Heavy Vehicle' },
    CHA: { code: 'CHA', native: 'च', plateType: 'private', desc: 'Private Car / Light Vehicle' },
    PA: { code: 'PA', native: 'प', plateType: 'private', desc: 'Private Motorcycle / Scooter' },
    KHA: { code: 'KHA', native: 'ख', plateType: 'commercial', desc: 'Commercial Bus / Truck' },
    JA: { code: 'JA', native: 'ज', plateType: 'commercial', desc: 'Commercial Taxi / Light Vehicle' },
    PHA: { code: 'PHA', native: 'फ', plateType: 'commercial', desc: 'Commercial Auto / 2-3 Wheeler' },
    HA: { code: 'HA', native: 'ह', plateType: 'commercial', desc: 'Commercial Tractor' },
    YA: { code: 'YA', native: 'य', plateType: 'tourist', desc: 'Tourist Vehicle' },
    GA: { code: 'GA', native: 'ग', plateType: 'government', desc: 'Government Heavy Vehicle' },
    JHA: { code: 'JHA', native: 'झ', plateType: 'government', desc: 'Government Car / Light Vehicle' },
    BA: { code: 'BA', native: 'ब', plateType: 'government', desc: 'Government Motorcycle' },
    GHA: { code: 'GHA', native: 'घ', plateType: 'corporation', desc: 'Corporation Heavy Vehicle' },
    NYA: { code: 'NYA', native: 'ञ', plateType: 'corporation', desc: 'Corporation Light Vehicle' },
    CD: { code: 'CD', native: 'सी.डी.', plateType: 'diplomatic', desc: 'Diplomatic Vehicle' }
  };

  const NEPAL_CATEGORY_ALIASES = {
    KA: 'KA', K: 'KA', 'क': 'KA',
    CHA: 'CHA', CA: 'CHA', CH: 'CHA', C: 'CHA', 'च': 'CHA',
    PA: 'PA', P: 'PA', 'प': 'PA',
    KHA: 'KHA', KH: 'KHA', 'ख': 'KHA',
    JA: 'JA', J: 'JA', 'ज': 'JA',
    PHA: 'PHA', FA: 'PHA', PH: 'PHA', F: 'PHA', 'फ': 'PHA',
    HA: 'HA', H: 'HA', 'ह': 'HA',
    YA: 'YA', Y: 'YA', 'य': 'YA',
    GA: 'GA', G: 'GA', 'ग': 'GA',
    JHA: 'JHA', JH: 'JHA', 'झ': 'JHA',
    BA: 'BA', B: 'BA', 'ब': 'BA',
    GHA: 'GHA', GH: 'GHA', 'घ': 'GHA',
    NYA: 'NYA', 'ÑA': 'NYA', NA: 'NYA', YNA: 'NYA', 'ञ': 'NYA',
    CD: 'CD', 'C.D.': 'CD', 'सी.डी.': 'CD', 'सीडी': 'CD'
  };

  const NEPAL_PHONETIC_FALLBACK = {
    A: 'अ', AA: 'आ', KA: 'क', KHA: 'ख', GA: 'ग', GHA: 'घ',
    CHA: 'च', CA: 'च', JA: 'ज', JHA: 'झ', NYA: 'ञ',
    TA: 'त', DA: 'द', DHA: 'ध', NA: 'न', NAA: 'ना',
    PA: 'प', PHA: 'फ', FA: 'फ', BA: 'ब', BAA: 'बा', BHE: 'भे', MA: 'म',
    YA: 'य', RA: 'र', RAA: 'रा', LA: 'ल', LU: 'लु',
    SA: 'स', SE: 'से', HA: 'ह', KO: 'को', ME: 'मे', PRA: 'प्र', PRADESH: 'प्रदेश'
  };

  const NEPAL_VALID_THEMES = {
    private: true, commercial: true, tourist: true,
    government: true, corporation: true, diplomatic: true
  };

  function tokenizeNepal(inputStr) {
    const normalized = normalizeDigitsToAscii(inputStr.trim().toUpperCase())
      .replace(/C\.D\./g, ' CD ')
      .replace(/बा\.प्र\./g, ' BAPRA ');

    const roughParts = normalized.split(/[\s.\-/]+/).filter(Boolean);
    const tokens = [];

    for (let i = 0; i < roughParts.length; i++) {
      const subParts = roughParts[i].match(/[A-ZÑ\u0900-\u097F]+|[0-9]+/g);
      if (subParts) {
        for (let j = 0; j < subParts.length; j++) {
          tokens.push(subParts[j]);
        }
      }
    }
    return tokens;
  }

  function parseNepal(rawInput) {
    const tokens = tokenizeNepal(rawInput);

    if (tokens.length === 0) {
      return {
        detectedType: 'private',
        digitsDisplay: '१२३४',
        digitsCaption: '1234 → १२३४',
        singleLine: 'बा २ च १२३४',
        line1Standard: 'बा २ च',
        line2Standard: '१२३४',
        breakdownTokens: []
      };
    }

    if (
      tokens.length === 4 &&
      !/^[0-9]+$/.test(tokens[0]) &&
      /^[0-9]+$/.test(tokens[1]) &&
      !/^[0-9]+$/.test(tokens[2]) &&
      /^[0-9]+$/.test(tokens[3])
    ) {
      const zKey = NEPAL_ZONE_ALIASES[tokens[0]];
      const zoneInfo = (zKey && NEPAL_ZONES[zKey]) ? NEPAL_ZONES[zKey] : {
        code: tokens[0],
        native: NEPAL_PHONETIC_FALLBACK[tokens[0]] || tokens[0],
        name: 'Zone'
      };

      const lotLatin = tokens[1];
      const lotNative = convertDigits(lotLatin, 'nepal');

      const cKey = NEPAL_CATEGORY_ALIASES[tokens[2]];
      const catInfo = (cKey && NEPAL_CATEGORIES[cKey]) ? NEPAL_CATEGORIES[cKey] : {
        code: tokens[2],
        native: NEPAL_PHONETIC_FALLBACK[tokens[2]] || tokens[2],
        plateType: 'private',
        desc: 'Category'
      };

      const serialLatin = tokens[3];
      const serialNative = convertDigits(serialLatin, 'nepal');

      return {
        detectedType: catInfo.plateType,
        digitsDisplay: serialNative,
        digitsCaption: serialLatin + ' → ' + serialNative,
        singleLine: zoneInfo.native + lotNative + catInfo.native + serialNative,
        line1Standard: zoneInfo.native + lotNative + catInfo.native,
        line2Standard: serialNative,
        breakdownTokens: [
          { role: 'Zone', latin: tokens[0], native: zoneInfo.native, meaning: zoneInfo.name },
          { role: 'Lot #', latin: lotLatin, native: lotNative, meaning: 'Batch number' },
          { role: 'Category', latin: tokens[2], native: catInfo.native, meaning: catInfo.desc },
          { role: 'Number', latin: serialLatin, native: serialNative, meaning: 'Vehicle digits' }
        ]
      };
    }

    const parts = [];
    const breakdownTokens = [];
    let detectedType = 'private';
    let lastDigitsLatin = '';
    let lastDigitsNative = '';

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (/^[0-9]+$/.test(tok)) {
        const isLast = i === tokens.length - 1;
        const dNum = convertDigits(tok, 'nepal');
        parts.push(dNum);
        lastDigitsLatin = tok;
        lastDigitsNative = dNum;
        breakdownTokens.push({
          role: isLast ? 'Number' : 'Lot / Code',
          latin: tok,
          native: dNum,
          meaning: isLast ? 'Vehicle digits' : 'Registration code'
        });
      } else if (i === 0 && NEPAL_ZONE_ALIASES[tok] && tokens.length >= 3) {
        const z = NEPAL_ZONES[NEPAL_ZONE_ALIASES[tok]];
        parts.push(z.native);
        breakdownTokens.push({ role: 'Zone', latin: tok, native: z.native, meaning: z.name });
      } else if (NEPAL_CATEGORY_ALIASES[tok]) {
        const c = NEPAL_CATEGORIES[NEPAL_CATEGORY_ALIASES[tok]];
        detectedType = c.plateType;
        parts.push(c.native);
        breakdownTokens.push({ role: 'Category', latin: tok, native: c.native, meaning: c.desc });
      } else if (NEPAL_ZONE_ALIASES[tok]) {
        const z = NEPAL_ZONES[NEPAL_ZONE_ALIASES[tok]];
        parts.push(z.native);
        breakdownTokens.push({ role: 'Zone', latin: tok, native: z.native, meaning: z.name });
      } else {
        const fb = NEPAL_PHONETIC_FALLBACK[tok] || tok;
        parts.push(fb);
        breakdownTokens.push({ role: 'Code', latin: tok, native: fb, meaning: 'Code' });
      }
    }

    const singleLine = parts.join('');
    const lastPart = parts[parts.length - 1] || '';
    const topParts = parts.length > 1 ? parts.slice(0, -1).join('') : singleLine;

    if (!lastDigitsNative) {
      lastDigitsLatin = tokens[tokens.length - 1];
      lastDigitsNative = lastPart;
    }

    return {
      detectedType: detectedType,
      digitsDisplay: lastDigitsNative,
      digitsCaption: lastDigitsLatin + ' → ' + lastDigitsNative,
      singleLine: singleLine,
      line1Standard: topParts,
      line2Standard: lastPart,
      breakdownTokens: breakdownTokens
    };
  }

  function renderNepalPlates(parsed, effectiveType) {
    const themeKey = NEPAL_VALID_THEMES[effectiveType] ? effectiveType : 'private';
    const specs = [
      { caption: 'Front Plate (1-Line)', lines: [parsed.singleLine] },
      { caption: 'Back Plate (2-Line)', lines: [parsed.line1Standard, parsed.line2Standard] }
    ];

    return specs.map(function (spec) {
      const isSingleLine = spec.lines.length === 1;
      const plate = document.createElement('div');
      plate.className = 'plate-graphic ' +
        (isSingleLine ? 'plate-1line ' : 'plate-2line ') +
        'plate-theme-' + themeKey;
      plate.setAttribute('role', 'img');
      plate.setAttribute('aria-label', spec.caption + ': ' + spec.lines.join(' '));

      if (isSingleLine) {
        const lineEl = document.createElement('div');
        lineEl.className = 'plate-line plate-line-single' + (spec.lines[0].length > 10 ? ' plate-line-long' : '');
        lineEl.textContent = spec.lines[0];
        plate.appendChild(lineEl);
      } else {
        const topEl = document.createElement('div');
        topEl.className = 'plate-line plate-line-top' + (spec.lines[0].length > 7 ? ' plate-line-long' : '');
        topEl.textContent = spec.lines[0];

        const bottomEl = document.createElement('div');
        bottomEl.className = 'plate-line plate-line-bottom';
        bottomEl.textContent = spec.lines[1];

        plate.appendChild(topEl);
        plate.appendChild(bottomEl);
      }

      return { element: plate, caption: spec.caption };
    });
  }

  // =========================================================
  // COUNTRY 2: EGYPT DATA & PARSER
  // =========================================================
  const EGYPT_LETTERS = [
    { code: 'A', native: 'أ', name: 'Alef' },
    { code: 'B', native: 'ب', name: 'Baa' },
    { code: 'G', native: 'ج', name: 'Geem' },
    { code: 'D', native: 'د', name: 'Dal' },
    { code: 'R', native: 'ر', name: 'Raa' },
    { code: 'S', native: 'س', name: 'Seen' },
    { code: 'C', native: 'ص', name: 'Saad' },
    { code: 'T', native: 'ط', name: 'Taa' },
    { code: 'E', native: 'ع', name: 'Ayn' },
    { code: 'F', native: 'ف', name: 'Faa' },
    { code: 'Q', native: 'ق', name: 'Qaf' },
    { code: 'K', native: 'ك', name: 'Kaf' },
    { code: 'L', native: 'ل', name: 'Lam' },
    { code: 'M', native: 'م', name: 'Meem' },
    { code: 'N', native: 'ن', name: 'Noon' },
    { code: 'H', native: 'ه', name: 'Haa' },
    { code: 'W', native: 'و', name: 'Waw' },
    { code: 'Y', native: 'ى', name: 'Yaa' }
  ];

  const EGYPT_LETTER_MAP = {};
  EGYPT_LETTERS.forEach(function (item) {
    EGYPT_LETTER_MAP[item.code] = item;
    EGYPT_LETTER_MAP[item.native] = item;
  });

  const EGYPT_LETTER_ALIASES = {
    A: 'A', ALIF: 'A', ALEF: 'A', 'ا': 'A', 'أ': 'A', 'إ': 'A',
    B: 'B', BAA: 'B', BA: 'B', 'ب': 'B',
    G: 'G', J: 'G', GEEM: 'G', JEEM: 'G', GIM: 'G', 'ج': 'G',
    D: 'D', DAL: 'D', 'د': 'D',
    R: 'R', RAA: 'R', RA: 'R', 'ر': 'R',
    S: 'S', SEEN: 'S', SIN: 'S', 'س': 'S',
    C: 'C', X: 'C', SAD: 'C', SAAD: 'C', 'ص': 'C',
    T: 'T', TAA: 'T', TA: 'T', 'ط': 'T', 'ت': 'T',
    E: 'E', AYN: 'E', AIN: 'E', 'ع': 'E',
    F: 'F', FAA: 'F', FA: 'F', 'ف': 'F',
    Q: 'Q', QAF: 'Q', 'ق': 'Q',
    K: 'K', KAF: 'K', 'ك': 'K',
    L: 'L', LAM: 'L', 'ل': 'L',
    M: 'M', MEEM: 'M', MIM: 'M', 'م': 'M',
    N: 'N', NOON: 'N', NUN: 'N', 'ن': 'N',
    H: 'H', HAA: 'H', HA: 'H', 'ه': 'H', 'هـ': 'H',
    W: 'W', U: 'W', WAW: 'W', O: 'W', 'و': 'W',
    Y: 'Y', I: 'Y', V: 'Y', YAA: 'Y', YA: 'Y', 'ي': 'Y', 'ى': 'Y'
  };

  const EGYPT_VALID_THEMES = {
    private: true, taxi: true, tourist: true, commercial: true, government: true
  };

  function parseEgypt(rawInput) {
    const normalized = normalizeDigitsToAscii(rawInput.trim().toUpperCase())
      .replace(/ـ/g, '');
    const roughParts = normalized.split(/[\s.\-/]+/).filter(Boolean);

    if (roughParts.length === 0) {
      return {
        detectedType: 'private',
        digitsDisplay: '١٢٣',
        digitsCaption: '123 → ١٢٣',
        digitsNative: '١٢٣',
        digitsLatin: '123',
        lettersNative: ['أ', 'ب', 'ج'],
        breakdownTokens: []
      };
    }

    const digitTokens = [];
    const letterItems = [];
    const breakdownTokens = [];

    for (let i = 0; i < roughParts.length; i++) {
      const subParts = roughParts[i].match(/[A-Z]+|[0-9]+|[\u0600-\u06FF]+/g);
      if (!subParts) continue;

      for (let j = 0; j < subParts.length; j++) {
        const part = subParts[j];
        if (/^[0-9]+$/.test(part)) {
          digitTokens.push(part);
          const nativeNum = convertDigits(part, 'egypt');
          breakdownTokens.push({
            role: 'Numbers',
            latin: part,
            native: nativeNum,
            meaning: 'Eastern Arabic digits'
          });
        } else if (EGYPT_LETTER_ALIASES[part]) {
          const info = EGYPT_LETTER_MAP[EGYPT_LETTER_ALIASES[part]];
          letterItems.push(info.native);
          breakdownTokens.push({
            role: 'Letter',
            latin: part,
            native: info.native,
            meaning: info.name
          });
        } else {
          // Split multi-letter input like "ABG" or "أبج" into individual Arabic letters
          for (let k = 0; k < part.length; k++) {
            const ch = part[k];
            const aliasKey = EGYPT_LETTER_ALIASES[ch];
            if (aliasKey && EGYPT_LETTER_MAP[aliasKey]) {
              const info = EGYPT_LETTER_MAP[aliasKey];
              letterItems.push(info.native);
              breakdownTokens.push({
                role: 'Letter',
                latin: ch,
                native: info.native,
                meaning: info.name
              });
            } else {
              letterItems.push(ch);
              breakdownTokens.push({
                role: 'Letter',
                latin: ch,
                native: ch,
                meaning: 'Character'
              });
            }
          }
        }
      }
    }

    const digitsLatin = digitTokens.join('');
    const digitsNative = convertDigits(digitsLatin, 'egypt');
    const displayDigits = digitsNative || letterItems.join(' ');
    const displayLatin = digitsLatin || roughParts.join(' ');

    return {
      detectedType: 'private',
      digitsDisplay: displayDigits,
      digitsCaption: displayLatin + ' → ' + displayDigits,
      digitsNative: digitsNative,
      digitsLatin: digitsLatin,
      lettersNative: letterItems,
      breakdownTokens: breakdownTokens
    };
  }

  function createEgyptHeader() {
    const header = document.createElement('div');
    header.className = 'egypt-header';

    const en = document.createElement('span');
    en.className = 'egypt-header-en';
    en.textContent = 'EGYPT';

    const ar = document.createElement('span');
    ar.className = 'egypt-header-ar';
    ar.textContent = 'مصر';

    header.appendChild(en);
    header.appendChild(ar);
    return header;
  }

  function createEgyptLettersEl(letters) {
    const lettersEl = document.createElement('div');
    lettersEl.className = 'egypt-letters';
    letters.forEach(function (ch) {
      const span = document.createElement('span');
      span.className = 'egypt-letter-char';
      span.textContent = ch;
      lettersEl.appendChild(span);
    });
    return lettersEl;
  }

  function renderEgyptPlates(parsed, effectiveType) {
    const themeKey = EGYPT_VALID_THEMES[effectiveType] ? effectiveType : 'private';
    const hasDigits = parsed.digitsNative.length > 0;
    const hasLetters = parsed.lettersNative.length > 0;

    // 1. Standard Wide Egyptian Plate
    const widePlate = document.createElement('div');
    widePlate.className = 'plate-graphic plate-egypt egypt-theme-' + themeKey;
    widePlate.setAttribute('role', 'img');
    widePlate.setAttribute('aria-label', 'Standard Egyptian Plate: ' + parsed.digitsNative + ' ' + parsed.lettersNative.join(' '));
    widePlate.appendChild(createEgyptHeader());

    const wideBody = document.createElement('div');
    wideBody.className = 'egypt-body';

    if (hasDigits) {
      const digitsEl = document.createElement('div');
      digitsEl.className = 'egypt-digits';
      digitsEl.textContent = parsed.digitsNative;
      wideBody.appendChild(digitsEl);
    }

    if (hasDigits && hasLetters) {
      const divider = document.createElement('div');
      divider.className = 'egypt-divider';
      wideBody.appendChild(divider);
    }

    if (hasLetters) {
      wideBody.appendChild(createEgyptLettersEl(parsed.lettersNative));
    }
    widePlate.appendChild(wideBody);

    // 2. Square / SUV Rear Plate
    const sqPlate = document.createElement('div');
    sqPlate.className = 'plate-graphic plate-egypt plate-egypt-square egypt-theme-' + themeKey;
    sqPlate.setAttribute('role', 'img');
    sqPlate.setAttribute('aria-label', 'Square Rear Egyptian Plate: ' + parsed.lettersNative.join(' ') + ' ' + parsed.digitsNative);
    sqPlate.appendChild(createEgyptHeader());

    const sqBody = document.createElement('div');
    sqBody.className = 'egypt-square-body';

    if (hasLetters) {
      sqBody.appendChild(createEgyptLettersEl(parsed.lettersNative));
    }
    if (hasDigits) {
      const sqDigits = document.createElement('div');
      sqDigits.className = 'egypt-digits';
      sqDigits.textContent = parsed.digitsNative;
      sqBody.appendChild(sqDigits);
    }
    sqPlate.appendChild(sqBody);

    return [
      { element: widePlate, caption: 'Standard Plate (Digits Left · Letters Right)' },
      { element: sqPlate, caption: 'Compact / Rear Plate Layout' }
    ];
  }

  // =========================================================
  // COUNTRY 3: IRAN DATA & PARSER
  // =========================================================
  const IRAN_LETTERS = {
    B: { code: 'B', native: 'ب', plateType: 'private', desc: 'Private Car (Be)' },
    J: { code: 'J', native: 'ج', plateType: 'private', desc: 'Private Car (Jim)' },
    D: { code: 'D', native: 'د', plateType: 'private', desc: 'Private Car (Dal)' },
    S: { code: 'S', native: 'س', plateType: 'private', desc: 'Private Car (Sin)' },
    SAD: { code: 'SAD', native: 'ص', plateType: 'private', desc: 'Private Car (Sad)' },
    TA: { code: 'TA', native: 'ط', plateType: 'private', desc: 'Private Car (Ta)' },
    Q: { code: 'Q', native: 'ق', plateType: 'private', desc: 'Private Car (Qaf)' },
    L: { code: 'L', native: 'ل', plateType: 'private', desc: 'Private Car (Lam)' },
    M: { code: 'M', native: 'م', plateType: 'private', desc: 'Private Car (Mim)' },
    N: { code: 'N', native: 'ن', plateType: 'private', desc: 'Private Car (Nun)' },
    V: { code: 'V', native: 'و', plateType: 'private', desc: 'Private Car (Vav)' },
    H: { code: 'H', native: 'ه', plateType: 'private', desc: 'Private Car (He)' },
    Y: { code: 'Y', native: 'ی', plateType: 'private', desc: 'Private Car (Ye)' },
    T: { code: 'T', native: 'ت', plateType: 'taxi', desc: 'Official Taxi (Yellow)' },
    AYN: { code: 'AYN', native: 'ع', plateType: 'commercial', desc: 'Public / Commercial (Yellow)' },
    ALEF: { code: 'ALEF', native: 'الف', plateType: 'government', desc: 'Government Vehicle (Red)' },
    P: { code: 'P', native: 'پ', plateType: 'police', desc: 'Police Vehicle (Dark Green)' }
  };

  const IRAN_LETTER_ALIASES = {
    B: 'B', BE: 'B', BAA: 'B', 'ب': 'B',
    J: 'J', JIM: 'J', G: 'J', 'ج': 'J',
    D: 'D', DAL: 'D', 'د': 'D',
    S: 'S', SIN: 'S', SEEN: 'S', 'س': 'S',
    SAD: 'SAD', SAAD: 'SAD', C: 'SAD', 'ص': 'SAD',
    TA: 'TA', TAA: 'TA', 'ط': 'TA',
    Q: 'Q', GH: 'Q', QAF: 'Q', 'ق': 'Q',
    L: 'L', LAM: 'L', 'ل': 'L',
    M: 'M', MIM: 'M', 'م': 'M',
    N: 'N', NUN: 'N', NOON: 'N', 'ن': 'N',
    V: 'V', W: 'V', VAV: 'V', 'و': 'V',
    H: 'H', HE: 'H', 'ه': 'H', 'هـ': 'H',
    Y: 'Y', YE: 'Y', I: 'Y', 'ی': 'Y', 'ي': 'Y',
    T: 'T', TE: 'T', TAXI: 'T', 'ت': 'T',
    AYN: 'AYN', AIN: 'AYN', O: 'AYN', E: 'AYN', 'ع': 'AYN',
    ALEF: 'ALEF', ALIF: 'ALEF', A: 'ALEF', 'الف': 'ALEF', 'ا': 'ALEF',
    P: 'P', PE: 'P', 'پ': 'P'
  };

  const IRAN_PROVINCE_NOTES = {
    '11': 'Tehran', '22': 'Tehran', '33': 'Tehran', '44': 'Tehran', '55': 'Tehran', '66': 'Tehran', '77': 'Tehran', '88': 'Tehran', '99': 'Tehran',
    '10': 'Tehran Province', '20': 'Tehran Province', '30': 'Tehran Province', '21': 'Tehran Province',
    '13': 'Isfahan', '23': 'Isfahan', '43': 'Isfahan', '53': 'Isfahan',
    '63': 'Shiraz / Fars', '73': 'Fars', '83': 'Fars', '93': 'Fars',
    '12': 'Mashhad / Khorasan', '32': 'Khorasan', '42': 'Khorasan',
    '15': 'Tabriz / East Azerbaijan', '25': 'East Azerbaijan',
    '54': 'Yazd', '64': 'Yazd', '16': 'Qom', '46': 'Gilan', '62': 'Mazandaran'
  };

  const IRAN_VALID_THEMES = {
    private: true, taxi: true, commercial: true, government: true, police: true
  };

  function parseIran(rawInput) {
    const normalized = normalizeDigitsToAscii(rawInput.trim().toUpperCase())
      .replace(/ایران/g, ' ')
      .replace(/IRAN/g, ' ');
    const roughParts = normalized.split(/[\s.\-/|]+/).filter(Boolean);

    const tokens = [];
    for (let i = 0; i < roughParts.length; i++) {
      const subParts = roughParts[i].match(/[A-Z]+|[0-9]+|[\u0600-\u06FF]+/g);
      if (subParts) {
        for (let j = 0; j < subParts.length; j++) {
          tokens.push(subParts[j]);
        }
      }
    }

    if (tokens.length === 0) {
      return {
        detectedType: 'private',
        digitsDisplay: '۱۲ · ۳۴۵',
        digitsCaption: '12 · 345 (Province 11 → ۱۱)',
        leftNum: '۱۲',
        letter: 'ب',
        midNum: '۳۴۵',
        province: '۱۱',
        breakdownTokens: []
      };
    }

    let leftNumLatin = '';
    let letterNative = '';
    let midNumLatin = '';
    let provinceLatin = '';
    let detectedType = 'private';
    const breakdownTokens = [];

    // Standard Iran format: [2-digit] [letter] [3-digit] ([2-digit province])
    const numTokens = [];
    let letterIndex = -1;
    for (let i = 0; i < tokens.length; i++) {
      if (/^[0-9]+$/.test(tokens[i])) {
        numTokens.push({ idx: i, val: tokens[i] });
      } else if (letterIndex === -1) {
        letterIndex = i;
      }
    }

    if (letterIndex !== -1) {
      const rawLetter = tokens[letterIndex];
      const alias = IRAN_LETTER_ALIASES[rawLetter];
      const info = alias ? IRAN_LETTERS[alias] : null;
      letterNative = info ? info.native : rawLetter;
      if (info) detectedType = info.plateType;

      const beforeNums = numTokens.filter(function (n) { return n.idx < letterIndex; });
      const afterNums = numTokens.filter(function (n) { return n.idx > letterIndex; });

      if (beforeNums.length > 0) {
        leftNumLatin = beforeNums[0].val;
      }
      if (afterNums.length >= 2) {
        midNumLatin = afterNums[0].val;
        provinceLatin = afterNums[1].val;
      } else if (afterNums.length === 1) {
        const val = afterNums[0].val;
        if (val.length === 5) {
          midNumLatin = val.slice(0, 3);
          provinceLatin = val.slice(3);
        } else {
          midNumLatin = val;
        }
      }

      if (leftNumLatin) {
        breakdownTokens.push({
          role: 'Prefix #',
          latin: leftNumLatin,
          native: convertDigits(leftNumLatin, 'iran'),
          meaning: '2-digit series'
        });
      }
      breakdownTokens.push({
        role: 'Letter',
        latin: rawLetter,
        native: letterNative,
        meaning: info ? info.desc : 'Persian letter'
      });
      if (midNumLatin) {
        breakdownTokens.push({
          role: 'Serial #',
          latin: midNumLatin,
          native: convertDigits(midNumLatin, 'iran'),
          meaning: '3-digit serial'
        });
      }
      if (provinceLatin) {
        const provName = IRAN_PROVINCE_NOTES[provinceLatin] || 'Province / city code';
        breakdownTokens.push({
          role: 'Province',
          latin: provinceLatin,
          native: convertDigits(provinceLatin, 'iran'),
          meaning: provName
        });
      }
    } else {
      // Numbers only fallback
      if (numTokens.length >= 3) {
        leftNumLatin = numTokens[0].val;
        midNumLatin = numTokens[1].val;
        provinceLatin = numTokens[2].val;
      } else if (numTokens.length === 2) {
        leftNumLatin = numTokens[0].val;
        midNumLatin = numTokens[1].val;
      } else if (numTokens.length === 1) {
        midNumLatin = numTokens[0].val;
      }
      numTokens.forEach(function (n, idx) {
        breakdownTokens.push({
          role: idx === numTokens.length - 1 && numTokens.length >= 3 ? 'Province' : 'Numbers',
          latin: n.val,
          native: convertDigits(n.val, 'iran'),
          meaning: 'Persian digits'
        });
      });
    }

    const leftNative = convertDigits(leftNumLatin, 'iran');
    const midNative = convertDigits(midNumLatin, 'iran');
    const provNative = convertDigits(provinceLatin, 'iran');

    const mainLatinParts = [leftNumLatin, midNumLatin].filter(Boolean);
    const mainNativeParts = [leftNative, midNative].filter(Boolean);
    const digitsDisplay = mainNativeParts.join(' · ') || provNative || letterNative;
    let digitsCaption = (mainLatinParts.join(' · ') || provinceLatin) + ' → ' + digitsDisplay;
    if (provinceLatin && mainNativeParts.length > 0) {
      digitsCaption += '  (Iran ' + provinceLatin + ' → ' + provNative + ')';
    }

    return {
      detectedType: detectedType,
      digitsDisplay: digitsDisplay,
      digitsCaption: digitsCaption,
      leftNum: leftNative,
      letter: letterNative,
      midNum: midNative,
      province: provNative,
      breakdownTokens: breakdownTokens
    };
  }

  function createIranBlueStrip() {
    const strip = document.createElement('div');
    strip.className = 'iran-strip';

    const flag = document.createElement('div');
    flag.className = 'iran-flag';
    const g = document.createElement('span'); g.className = 'iran-flag-green';
    const w = document.createElement('span'); w.className = 'iran-flag-white';
    const r = document.createElement('span'); r.className = 'iran-flag-red';
    flag.appendChild(g);
    flag.appendChild(w);
    flag.appendChild(r);

    const text = document.createElement('div');
    text.className = 'iran-strip-text';
    text.textContent = 'I.R.\nIRAN';

    strip.appendChild(flag);
    strip.appendChild(text);
    return strip;
  }

  function renderIranPlates(parsed, effectiveType) {
    const themeKey = IRAN_VALID_THEMES[effectiveType] ? effectiveType : 'private';

    // 1. Standard Horizontal Car Plate
    const plate = document.createElement('div');
    plate.className = 'plate-graphic plate-iran iran-theme-' + themeKey;
    plate.setAttribute('role', 'img');
    plate.setAttribute('aria-label', 'Standard Iranian Plate: ' + [parsed.leftNum, parsed.letter, parsed.midNum, parsed.province].filter(Boolean).join(' '));

    plate.appendChild(createIranBlueStrip());

    const main = document.createElement('div');
    main.className = 'iran-main';

    if (parsed.leftNum) {
      const leftEl = document.createElement('span');
      leftEl.className = 'iran-num';
      leftEl.textContent = parsed.leftNum;
      main.appendChild(leftEl);
    }
    if (parsed.letter) {
      const letterEl = document.createElement('span');
      letterEl.className = 'iran-letter';
      letterEl.textContent = parsed.letter;
      main.appendChild(letterEl);
    }
    if (parsed.midNum) {
      const midEl = document.createElement('span');
      midEl.className = 'iran-num';
      midEl.textContent = parsed.midNum;
      main.appendChild(midEl);
    }
    plate.appendChild(main);

    if (parsed.province) {
      const provBox = document.createElement('div');
      provBox.className = 'iran-province';

      if (themeKey === 'taxi') {
        const taxiTag = document.createElement('span');
        taxiTag.className = 'iran-taxi-tag';
        taxiTag.textContent = 'TAXI';
        provBox.appendChild(taxiTag);
      }

      const iranLabel = document.createElement('span');
      iranLabel.className = 'iran-province-label';
      iranLabel.textContent = 'ایران';

      const provNum = document.createElement('span');
      provNum.className = 'iran-province-num';
      provNum.textContent = parsed.province;

      provBox.appendChild(iranLabel);
      provBox.appendChild(provNum);
      plate.appendChild(provBox);
    }

    // 2. Compact 2-Line Plate (Motorcycle / Rear Square)
    const compact = document.createElement('div');
    compact.className = 'plate-graphic plate-iran plate-iran-2line iran-theme-' + themeKey;
    compact.setAttribute('role', 'img');
    compact.setAttribute('aria-label', 'Compact Iranian Plate');

    compact.appendChild(createIranBlueStrip());

    const body2 = document.createElement('div');
    body2.className = 'iran-2line-body';

    const topRow = document.createElement('div');
    topRow.className = 'iran-2line-top';
    const topStr = [parsed.leftNum, parsed.letter, parsed.province ? ('ایران ' + parsed.province) : ''].filter(Boolean).join('  ');
    topRow.textContent = topStr || parsed.midNum;

    const botRow = document.createElement('div');
    botRow.className = 'iran-2line-bottom';
    botRow.textContent = parsed.midNum || parsed.leftNum || parsed.province;

    body2.appendChild(topRow);
    body2.appendChild(botRow);
    compact.appendChild(body2);

    return [
      { element: plate, caption: 'Standard Car Plate (Front & Rear)' },
      { element: compact, caption: 'Compact 2-Line Layout' }
    ];
  }

  // =========================================================
  // COUNTRY 4: BANGLADESH DATA & PARSER (BRTA)
  // =========================================================
  const BD_REGIONS = {
    DHAKA_METRO: { code: 'DHAKA METRO', native: 'ঢাকা মেট্রো', name: 'Dhaka Metro' },
    CTG_METRO: { code: 'CHATTOGRAM METRO', native: 'চট্টগ্রাম মেট্রো', name: 'Chattogram Metro' },
    SYLHET_METRO: { code: 'SYLHET METRO', native: 'সিলেট মেট্রো', name: 'Sylhet Metro' },
    RAJSHAHI_METRO: { code: 'RAJSHAHI METRO', native: 'রাজশাহী মেট্রো', name: 'Rajshahi Metro' },
    KHULNA_METRO: { code: 'KHULNA METRO', native: 'খুলনা মেট্রো', name: 'Khulna Metro' },
    BARISAL_METRO: { code: 'BARISAL METRO', native: 'বরিশাল মেট্রো', name: 'Barishal Metro' },
    RANGPUR_METRO: { code: 'RANGPUR METRO', native: 'রংপুর মেট্রো', name: 'Rangpur Metro' },
    MYMENSINGH_METRO: { code: 'MYMENSINGH METRO', native: 'ময়মনসিংহ মেট্রো', name: 'Mymensingh Metro' },
    GAZIPUR: { code: 'GAZIPUR', native: 'গাজীপুর', name: 'Gazipur' },
    CUMILLA: { code: 'CUMILLA', native: 'কুমিল্লা', name: 'Cumilla' },
    NARAYANGANJ: { code: 'NARAYANGANJ', native: 'নারায়ণগঞ্জ', name: 'Narayanganj' },
    COXSBAZAR: { code: "COX'S BAZAR", native: 'কক্সবাজার', name: "Cox's Bazar" }
  };

  const BD_REGION_ALIASES = {
    'DHAKA METRO': 'DHAKA_METRO', 'DM': 'DHAKA_METRO', 'DHAKA': 'DHAKA_METRO', 'ঢাকা মেট্রো': 'DHAKA_METRO', 'ঢাকা': 'DHAKA_METRO',
    'CHATTOGRAM METRO': 'CTG_METRO', 'CHITTAGONG METRO': 'CTG_METRO', 'CTG METRO': 'CTG_METRO', 'CTG': 'CTG_METRO', 'CHITTAGONG': 'CTG_METRO', 'CHATTOGRAM': 'CTG_METRO', 'চট্টগ্রাম মেট্রো': 'CTG_METRO',
    'SYLHET METRO': 'SYLHET_METRO', 'SYLHET': 'SYLHET_METRO', 'সিলেট মেট্রো': 'SYLHET_METRO',
    'RAJSHAHI METRO': 'RAJSHAHI_METRO', 'RAJSHAHI': 'RAJSHAHI_METRO', 'রাজশাহী মেট্রো': 'RAJSHAHI_METRO',
    'KHULNA METRO': 'KHULNA_METRO', 'KHULNA': 'KHULNA_METRO', 'খুলনা মেট্রো': 'KHULNA_METRO',
    'BARISAL METRO': 'BARISAL_METRO', 'BARISHAL METRO': 'BARISAL_METRO', 'BARISAL': 'BARISAL_METRO', 'BARISHAL': 'BARISAL_METRO', 'বরিশাল মেট্রো': 'BARISAL_METRO',
    'RANGPUR METRO': 'RANGPUR_METRO', 'RANGPUR': 'RANGPUR_METRO', 'রংপুর মেট্রো': 'RANGPUR_METRO',
    'MYMENSINGH METRO': 'MYMENSINGH_METRO', 'MYMENSINGH': 'MYMENSINGH_METRO', 'ময়মনসিংহ মেট্রো': 'MYMENSINGH_METRO',
    'GAZIPUR': 'GAZIPUR', 'গাজীপুর': 'GAZIPUR',
    'CUMILLA': 'CUMILLA', 'COMILLA': 'CUMILLA', 'কুমিল্লা': 'CUMILLA',
    'NARAYANGANJ': 'NARAYANGANJ', 'নারায়ণগঞ্জ': 'NARAYANGANJ',
    "COX'S BAZAR": 'COXSBAZAR', 'COXS BAZAR': 'COXSBAZAR', 'COXSBAZAR': 'COXSBAZAR', 'কক্সবাজার': 'COXSBAZAR'
  };

  const BD_CLASSES = {
    KA: { code: 'KA', native: 'ক', plateType: 'private', desc: 'Private Car (up to 1000cc)' },
    KHA: { code: 'KHA', native: 'খ', plateType: 'private', desc: 'Private Car (1001–1300cc)' },
    GA: { code: 'GA', native: 'গ', plateType: 'private', desc: 'Private Sedan (1301cc+ / Uber)' },
    GHA: { code: 'GHA', native: 'ঘ', plateType: 'private', desc: 'Private SUV / Jeep' },
    CHA: { code: 'CHA', native: 'চ', plateType: 'private', desc: 'Microbus' },
    HA: { code: 'HA', native: 'হ', plateType: 'private', desc: 'Motorcycle (up to 100cc)' },
    LA: { code: 'LA', native: 'ল', plateType: 'private', desc: 'Motorcycle (over 100cc)' },
    PA: { code: 'PA', native: 'প', plateType: 'commercial', desc: 'Taxi / Public Hire Car' },
    JA: { code: 'JA', native: 'জ', plateType: 'commercial', desc: 'Minibus / Coach' },
    BA: { code: 'BA', native: 'ব', plateType: 'commercial', desc: 'Public Bus' },
    TA: { code: 'TA', native: 'ট', plateType: 'commercial', desc: 'Commercial Truck' },
    THA: { code: 'THA', native: 'ঠ', plateType: 'commercial', desc: 'Pickup / Utility' },
    MA: { code: 'MA', native: 'ম', plateType: 'commercial', desc: 'Delivery Van / Pickup' },
    DA: { code: 'DA', native: 'ড', plateType: 'commercial', desc: 'Heavy Bus / Truck' },
    RA: { code: 'RA', native: 'র', plateType: 'commercial', desc: 'Rental / Tourist Car' }
  };

  const BD_CLASS_ALIASES = {
    KA: 'KA', K: 'KA', KO: 'KA', 'ক': 'KA',
    KHA: 'KHA', KH: 'KHA', 'খ': 'KHA',
    GA: 'GA', G: 'GA', GO: 'GA', 'গ': 'GA',
    GHA: 'GHA', GH: 'GHA', 'ঘ': 'GHA',
    CHA: 'CHA', CH: 'CHA', CA: 'CHA', 'চ': 'CHA',
    HA: 'HA', H: 'HA', 'হ': 'HA',
    LA: 'LA', L: 'LA', 'ল': 'LA',
    PA: 'PA', P: 'PA', PO: 'PA', 'প': 'PA',
    JA: 'JA', J: 'JA', JO: 'JA', 'জ': 'JA',
    BA: 'BA', B: 'BA', BO: 'BA', 'ব': 'BA',
    TA: 'TA', T: 'TA', TO: 'TA', 'ট': 'TA',
    THA: 'THA', TH: 'THA', 'ঠ': 'THA',
    MA: 'MA', M: 'MA', MO: 'MA', 'ম': 'MA',
    DA: 'DA', D: 'DA', 'ড': 'DA',
    RA: 'RA', R: 'RA', 'র': 'RA'
  };

  const BD_VALID_THEMES = { private: true, commercial: true };

  function parseBangladesh(rawInput) {
    const normalized = normalizeDigitsToAscii(rawInput.trim().toUpperCase());
    const roughParts = normalized.split(/[\s.\-/]+/).filter(Boolean);

    const tokens = [];
    for (let i = 0; i < roughParts.length; i++) {
      const subParts = roughParts[i].match(/[A-Z']+|[\u0980-\u09FF]+|[0-9]+/g);
      if (subParts) {
        for (let j = 0; j < subParts.length; j++) {
          tokens.push(subParts[j]);
        }
      }
    }

    if (tokens.length === 0) {
      return {
        detectedType: 'private',
        digitsDisplay: '৩৪৫৬',
        digitsCaption: '3456 → ৩৪৫৬',
        topLine: 'ঢাকা মেট্রো-গ',
        bottomLine: '১২-৩৪৫৬',
        singleLine: 'ঢাকা মেট্রো-গ ১২-৩৪৫৬',
        breakdownTokens: []
      };
    }

    let regionNative = '';
    let classNative = '';
    let detectedType = 'private';
    const numTokens = [];
    const breakdownTokens = [];

    let idx = 0;
    // Check 2-word region prefix first (e.g. "DHAKA METRO")
    if (tokens.length >= 2) {
      const pairKey = tokens[0] + ' ' + tokens[1];
      if (BD_REGION_ALIASES[pairKey]) {
        const reg = BD_REGIONS[BD_REGION_ALIASES[pairKey]];
        regionNative = reg.native;
        breakdownTokens.push({ role: 'City / Metro', latin: pairKey, native: reg.native, meaning: reg.name });
        idx = 2;
      }
    }

    if (!regionNative && idx < tokens.length && BD_REGION_ALIASES[tokens[idx]]) {
      const reg = BD_REGIONS[BD_REGION_ALIASES[tokens[idx]]];
      regionNative = reg.native;
      breakdownTokens.push({ role: 'City / Metro', latin: tokens[idx], native: reg.native, meaning: reg.name });
      idx = 1;
    }

    for (; idx < tokens.length; idx++) {
      const tok = tokens[idx];
      if (tok === 'METRO' || tok === 'মেট্রো') {
        continue;
      }
      if (/^[0-9]+$/.test(tok)) {
        const dNum = convertDigits(tok, 'bangladesh');
        numTokens.push({ latin: tok, native: dNum });
        const isLast = idx === tokens.length - 1;
        breakdownTokens.push({
          role: isLast ? 'Serial #' : 'Series #',
          latin: tok,
          native: dNum,
          meaning: isLast ? '4-digit vehicle number' : '2-digit series'
        });
      } else if (!classNative && BD_CLASS_ALIASES[tok]) {
        const cls = BD_CLASSES[BD_CLASS_ALIASES[tok]];
        classNative = cls.native;
        detectedType = cls.plateType;
        breakdownTokens.push({ role: 'Class', latin: tok, native: cls.native, meaning: cls.desc });
      } else if (!regionNative && BD_REGION_ALIASES[tok]) {
        const reg = BD_REGIONS[BD_REGION_ALIASES[tok]];
        regionNative = reg.native;
        breakdownTokens.push({ role: 'City / Metro', latin: tok, native: reg.native, meaning: reg.name });
      } else {
        if (!classNative) {
          classNative = tok;
        }
        breakdownTokens.push({ role: 'Code', latin: tok, native: tok, meaning: 'Code' });
      }
    }

    let bottomLine = '';
    if (numTokens.length >= 2) {
      bottomLine = numTokens.map(function (n) { return n.native; }).join('-');
    } else if (numTokens.length === 1) {
      const raw = numTokens[0].latin;
      if (raw.length === 6) {
        bottomLine = convertDigits(raw.slice(0, 2), 'bangladesh') + '-' + convertDigits(raw.slice(2), 'bangladesh');
      } else {
        bottomLine = numTokens[0].native;
      }
    }

    const topParts = [regionNative, classNative].filter(Boolean);
    const topLine = topParts.join('-');
    const singleLine = [topLine, bottomLine].filter(Boolean).join(' ');

    let lastLatin = '';
    let lastNative = '';
    if (numTokens.length > 0) {
      const last = numTokens[numTokens.length - 1];
      if (last.latin.length > 4) {
        lastLatin = last.latin.slice(-4);
        lastNative = convertDigits(lastLatin, 'bangladesh');
      } else {
        lastLatin = last.latin;
        lastNative = last.native;
      }
    } else {
      lastLatin = rawInput.trim().toUpperCase();
      lastNative = topLine || lastLatin;
    }

    return {
      detectedType: detectedType,
      digitsDisplay: lastNative,
      digitsCaption: lastLatin + ' → ' + lastNative,
      topLine: topLine || bottomLine,
      bottomLine: bottomLine || topLine,
      singleLine: singleLine,
      breakdownTokens: breakdownTokens
    };
  }

  function renderBangladeshPlates(parsed, effectiveType) {
    const themeKey = BD_VALID_THEMES[effectiveType] ? effectiveType : 'private';

    // 1. Standard 2-Line BRTA Plate
    const plate2 = document.createElement('div');
    plate2.className = 'plate-graphic plate-bangladesh bd-theme-' + themeKey;
    plate2.setAttribute('role', 'img');
    plate2.setAttribute('aria-label', 'Bangladesh 2-Line Plate: ' + parsed.singleLine);

    const frame2 = document.createElement('div');
    frame2.className = 'bd-inner-frame';

    if (parsed.topLine && parsed.topLine !== parsed.bottomLine) {
      const topEl = document.createElement('div');
      topEl.className = 'bd-line-top' + (parsed.topLine.length > 15 ? ' bd-line-long' : '');
      topEl.textContent = parsed.topLine;
      frame2.appendChild(topEl);
    }

    const botEl = document.createElement('div');
    botEl.className = 'bd-line-bottom';
    botEl.textContent = parsed.bottomLine;
    frame2.appendChild(botEl);
    plate2.appendChild(frame2);

    // 2. 1-Line Strip Plate
    const plate1 = document.createElement('div');
    plate1.className = 'plate-graphic plate-bangladesh bd-theme-' + themeKey;
    plate1.setAttribute('role', 'img');
    plate1.setAttribute('aria-label', 'Bangladesh 1-Line Plate: ' + parsed.singleLine);

    const frame1 = document.createElement('div');
    frame1.className = 'bd-inner-frame';

    const singleEl = document.createElement('div');
    singleEl.className = 'bd-line-single' + (parsed.singleLine.length > 18 ? ' bd-line-long' : '');
    singleEl.textContent = parsed.singleLine;
    frame1.appendChild(singleEl);
    plate1.appendChild(frame1);

    return [
      { element: plate2, caption: 'Standard BRTA 2-Line Plate' },
      { element: plate1, caption: '1-Line Wide Plate' }
    ];
  }

  // =========================================================
  // COUNTRY 5: MYANMAR DATA & PARSER
  // =========================================================
  const MM_REGIONS = {
    YGN: { code: 'YGN', native: 'ရန်ကုန်', name: 'Yangon' },
    MDY: { code: 'MDY', native: 'မန္တလေး', name: 'Mandalay' },
    NPT: { code: 'NPT', native: 'နေပြည်တော်', name: 'Naypyidaw' },
    SHN: { code: 'SHN', native: 'ရှမ်း', name: 'Shan' },
    BGO: { code: 'BGO', native: 'ပဲခူး', name: 'Bago' },
    AYY: { code: 'AYY', native: 'ဧရာဝတီ', name: 'Ayeyarwady' },
    MON: { code: 'MON', native: 'မွန်', name: 'Mon' },
    SGG: { code: 'SGG', native: 'စစ်ကိုင်း', name: 'Sagaing' },
    MGY: { code: 'MGY', native: 'မကွေး', name: 'Magway' },
    TNI: { code: 'TNI', native: 'တနင်္သာရီ', name: 'Tanintharyi' },
    KCN: { code: 'KCN', native: 'ကချင်', name: 'Kachin' },
    RKE: { code: 'RKE', native: 'ရခိုင်', name: 'Rakhine' }
  };

  const MM_REGION_ALIASES = {
    YGN: 'YGN', YANGON: 'YGN', 'ရန်ကုန်': 'YGN',
    MDY: 'MDY', MANDALAY: 'MDY', 'မန္တလေး': 'MDY',
    NPT: 'NPT', NAYPYIDAW: 'NPT', 'နေပြည်တော်': 'NPT',
    SHN: 'SHN', SHAN: 'SHN', 'ရှမ်း': 'SHN',
    BGO: 'BGO', BAGO: 'BGO', 'ပဲခူး': 'BGO',
    AYY: 'AYY', AYEYARWADY: 'AYY', 'ဧရာဝတီ': 'AYY',
    MON: 'MON', 'မွန်': 'MON',
    SGG: 'SGG', SAGAING: 'SGG', 'စစ်ကိုင်း': 'SGG',
    MGY: 'MGY', MAGWAY: 'MGY', 'မကွေး': 'MGY',
    TNI: 'TNI', TANINTHARYI: 'TNI', 'တနင်္သာရီ': 'TNI',
    KCN: 'KCN', KACHIN: 'KCN', 'ကချင်': 'KCN',
    RKE: 'RKE', RAKHINE: 'RKE', 'ရခိုင်': 'RKE'
  };

  const MM_LETTERS = {
    KA: { code: 'KA', native: 'က', name: 'Ka' },
    KHA: { code: 'KHA', native: 'ခ', name: 'Kha' },
    GA: { code: 'GA', native: 'ဂ', name: 'Ga' },
    NGA: { code: 'NGA', native: 'င', name: 'Nga' },
    SA: { code: 'SA', native: 'စ', name: 'Sa' },
    HSA: { code: 'HSA', native: 'ဆ', name: 'Hsa' },
    ZA: { code: 'ZA', native: 'ဇ', name: 'Za' },
    NYA: { code: 'NYA', native: 'ည', name: 'Nya' },
    TA: { code: 'TA', native: 'တ', name: 'Ta' },
    HTA: { code: 'HTA', native: 'ထ', name: 'Hta' },
    DA: { code: 'DA', native: 'ဒ', name: 'Da' },
    NA: { code: 'NA', native: 'န', name: 'Na' },
    PA: { code: 'PA', native: 'ပ', name: 'Pa' },
    PHA: { code: 'PHA', native: 'ဖ', name: 'Pha' },
    BA: { code: 'BA', native: 'ဗ', name: 'Ba' },
    MA: { code: 'MA', native: 'မ', name: 'Ma' },
    YA: { code: 'YA', native: 'ယ', name: 'Ya' },
    RA: { code: 'RA', native: 'ရ', name: 'Ra' },
    LA: { code: 'LA', native: 'လ', name: 'La' },
    WA: { code: 'WA', native: 'ဝ', name: 'Wa' },
    THA: { code: 'THA', native: 'သ', name: 'Tha' },
    HA: { code: 'HA', native: 'ဟ', name: 'Ha' },
    A: { code: 'A', native: 'အ', name: 'A' }
  };

  const MM_LETTER_ALIASES = {
    KA: 'KA', K: 'KA', 'က': 'KA',
    KHA: 'KHA', KH: 'KHA', 'ခ': 'KHA',
    GA: 'GA', G: 'GA', 'ဂ': 'GA',
    NGA: 'NGA', NG: 'NGA', 'င': 'NGA',
    SA: 'SA', S: 'SA', C: 'SA', 'စ': 'SA',
    HSA: 'HSA', CH: 'HSA', Q: 'HSA', 'ဆ': 'HSA',
    ZA: 'ZA', Z: 'ZA', J: 'ZA', 'ဇ': 'ZA',
    NYA: 'NYA', NY: 'NYA', 'ည': 'NYA',
    TA: 'TA', T: 'TA', 'တ': 'TA',
    HTA: 'HTA', HT: 'HTA', 'ထ': 'HTA',
    DA: 'DA', D: 'DA', 'ဒ': 'DA',
    NA: 'NA', N: 'NA', 'န': 'NA',
    PA: 'PA', P: 'PA', 'ပ': 'PA',
    PHA: 'PHA', PH: 'PHA', F: 'PHA', 'ဖ': 'PHA',
    BA: 'BA', B: 'BA', 'ဗ': 'BA',
    MA: 'MA', M: 'MA', 'မ': 'MA',
    YA: 'YA', Y: 'YA', 'ယ': 'YA',
    RA: 'RA', R: 'RA', 'ရ': 'RA',
    LA: 'LA', L: 'LA', 'လ': 'LA',
    WA: 'WA', W: 'WA', 'ဝ': 'WA',
    THA: 'THA', TH: 'THA', 'သ': 'THA',
    HA: 'HA', H: 'HA', 'ဟ': 'HA',
    A: 'A', 'အ': 'A'
  };

  const MM_VALID_THEMES = {
    commercial: true, private: true, tourist: true, religious: true
  };

  function parseMyanmar(rawInput) {
    const normalized = normalizeDigitsToAscii(rawInput.trim().toUpperCase());
    const roughParts = normalized.split(/[\s.\-/]+/).filter(Boolean);

    const tokens = [];
    for (let i = 0; i < roughParts.length; i++) {
      const subParts = roughParts[i].match(/[A-Z]+|[\u1000-\u109F]+|[0-9]+/g);
      if (subParts) {
        for (let j = 0; j < subParts.length; j++) {
          tokens.push(subParts[j]);
        }
      }
    }

    if (tokens.length === 0) {
      return {
        detectedType: 'commercial',
        digitsDisplay: '၄၅၆၇',
        digitsCaption: '4567 → ၄၅၆၇',
        topLine: 'ရန်ကုန်',
        bottomLine: '၃က-၄၅၆၇',
        singleLine: 'ရန်ကုန် ၃က-၄၅၆၇',
        breakdownTokens: []
      };
    }

    let regionNative = '';
    const prefixParts = [];
    let serialLatin = '';
    let serialNative = '';
    const breakdownTokens = [];

    let startIdx = 0;
    if (MM_REGION_ALIASES[tokens[0]]) {
      const reg = MM_REGIONS[MM_REGION_ALIASES[tokens[0]]];
      regionNative = reg.native;
      breakdownTokens.push({ role: 'Region', latin: tokens[0], native: reg.native, meaning: reg.name });
      startIdx = 1;
    }

    // Find last numeric token as vehicle serial
    let lastNumIdx = -1;
    for (let i = tokens.length - 1; i >= startIdx; i--) {
      if (/^[0-9]+$/.test(tokens[i])) {
        lastNumIdx = i;
        break;
      }
    }

    for (let i = startIdx; i < tokens.length; i++) {
      const tok = tokens[i];
      if (i === lastNumIdx) {
        serialLatin = tok;
        serialNative = convertDigits(tok, 'myanmar');
        breakdownTokens.push({ role: 'Number', latin: tok, native: serialNative, meaning: 'Burmese digits' });
      } else if (/^[0-9]+$/.test(tok)) {
        const dNum = convertDigits(tok, 'myanmar');
        prefixParts.push(dNum);
        breakdownTokens.push({ role: 'Series #', latin: tok, native: dNum, meaning: 'Prefix number' });
      } else if (MM_LETTER_ALIASES[tok]) {
        const ltr = MM_LETTERS[MM_LETTER_ALIASES[tok]];
        prefixParts.push(ltr.native);
        breakdownTokens.push({ role: 'Letter', latin: tok, native: ltr.native, meaning: 'Burmese ' + ltr.name });
      } else {
        // Fallback: split unknown Latin letters individually
        let built = '';
        for (let k = 0; k < tok.length; k++) {
          const ch = tok[k];
          const a = MM_LETTER_ALIASES[ch];
          built += a ? MM_LETTERS[a].native : ch;
        }
        prefixParts.push(built);
        breakdownTokens.push({ role: 'Code', latin: tok, native: built, meaning: 'Series letter' });
      }
    }

    const prefixStr = prefixParts.join('');
    const serialBlock = [prefixStr, serialNative].filter(Boolean).join(prefixStr && serialNative ? '-' : '');
    let topLine = '';
    let bottomLine = '';

    if (regionNative) {
      topLine = regionNative;
      bottomLine = serialBlock || regionNative;
    } else if (prefixStr && serialNative) {
      topLine = prefixStr;
      bottomLine = serialNative;
    } else {
      topLine = '';
      bottomLine = serialBlock;
    }

    const singleLine = [regionNative, serialBlock].filter(Boolean).join(' ');
    const displayLatin = serialLatin || rawInput.trim().toUpperCase();
    const displayNative = serialNative || serialBlock || regionNative;

    return {
      detectedType: 'commercial',
      digitsDisplay: displayNative,
      digitsCaption: displayLatin + ' → ' + displayNative,
      topLine: topLine,
      bottomLine: bottomLine,
      singleLine: singleLine,
      breakdownTokens: breakdownTokens
    };
  }

  function renderMyanmarPlates(parsed, effectiveType) {
    const themeKey = MM_VALID_THEMES[effectiveType] ? effectiveType : 'commercial';

    // 1. Standard 2-Line Burmese Plate
    const plate2 = document.createElement('div');
    plate2.className = 'plate-graphic plate-myanmar mm-theme-' + themeKey;
    plate2.setAttribute('role', 'img');
    plate2.setAttribute('aria-label', 'Myanmar 2-Line Plate: ' + parsed.singleLine);

    const frame2 = document.createElement('div');
    frame2.className = 'mm-inner-frame';

    if (parsed.topLine) {
      const topEl = document.createElement('div');
      topEl.className = 'mm-line-top';
      topEl.textContent = parsed.topLine;
      frame2.appendChild(topEl);
    }

    const botEl = document.createElement('div');
    botEl.className = 'mm-line-bottom';
    botEl.textContent = parsed.bottomLine;
    frame2.appendChild(botEl);
    plate2.appendChild(frame2);

    // 2. 1-Line Plate
    const plate1 = document.createElement('div');
    plate1.className = 'plate-graphic plate-myanmar mm-theme-' + themeKey;
    plate1.setAttribute('role', 'img');
    plate1.setAttribute('aria-label', 'Myanmar 1-Line Plate: ' + parsed.singleLine);

    const frame1 = document.createElement('div');
    frame1.className = 'mm-inner-frame';

    const singleEl = document.createElement('div');
    singleEl.className = 'mm-line-single' + (parsed.singleLine.length > 14 ? ' mm-line-long' : '');
    singleEl.textContent = parsed.singleLine;
    frame1.appendChild(singleEl);
    plate1.appendChild(frame1);

    return [
      { element: plate2, caption: 'Standard 2-Line Burmese Plate' },
      { element: plate1, caption: '1-Line Plate' }
    ];
  }

  // =========================================================
  // COUNTRY CONFIGURATIONS & REFERENCE GUIDES
  // =========================================================
  const COUNTRIES = {
    nepal: {
      title: 'Nepal Car Plate Visualizer',
      subtitle: 'Having trouble finding your ride in Nepal? Enter your car plate below and see what it looks like.',
      defaultInput: 'BA 2 CHA 1234',
      placeholder: 'e.g. BA 2 CHA 1234',
      digitsLabel: 'Last 4 Digits in Nepali',
      defaultType: 'auto',
      typeOptions: [
        { key: 'auto', label: 'Auto', dotClass: '' },
        { key: 'private', label: 'Private', dotClass: 'dot-private' },
        { key: 'commercial', label: 'Commercial / Taxi', dotClass: 'dot-commercial' },
        { key: 'tourist', label: 'Tourist', dotClass: 'dot-tourist' }
      ],
      parse: parseNepal,
      renderPlates: renderNepalPlates,
      guide: {
        heading: 'How Nepal Plates Are Formed',
        intro: 'Traditional Nepal plates follow the Zone + Lot # + Category + 4 Digits format (e.g. BA 2 CHA 1234 → बा २ च १२३४).',
        numeralsHeading: 'Nepali Numerals (0–9)',
        tableHeading: 'Vehicle Category & Plate Color',
        tableHeaders: ['Type (Color)', 'Car / Van (Light)', 'Bike / Scooter', 'Bus / Truck (Heavy)'],
        tableRows: [
          { badgeClass: 'badge-private', badgeText: 'Private (Red)', cells: ['च (CHA / CA)', 'प (PA)', 'क (KA)'] },
          { badgeClass: 'badge-commercial', badgeText: 'Commercial / Taxi (Black)', cells: ['ज (JA)', 'फ (PHA / FA)', 'ख (KHA)'] },
          { badgeClass: 'badge-tourist', badgeText: 'Tourist (Green)', cells: ['य (YA)', 'य (YA)', 'य (YA)'] },
          { badgeClass: 'badge-gov', badgeText: 'Government (White/Red)', cells: ['झ (JHA)', 'ब (BA)', 'ग (GA)'] }
        ],
        refHeading: 'Zone Codes (First Character)',
        refItems: Object.keys(NEPAL_ZONES).map(function (k) {
          return { native: NEPAL_ZONES[k].native, label: NEPAL_ZONES[k].code + ' (' + NEPAL_ZONES[k].name + ')' };
        })
      }
    },

    egypt: {
      title: 'Egypt Car Plate Visualizer',
      subtitle: 'Finding your Uber or taxi in Cairo or Luxor? Convert Latin plate letters & numbers into Arabic script.',
      defaultInput: '123 A B G',
      placeholder: 'e.g. 123 A B G or ABG 123',
      digitsLabel: 'Digits in Eastern Arabic',
      defaultType: 'private',
      typeOptions: [
        { key: 'private', label: 'Private / Uber', dotClass: 'dot-egypt-private' },
        { key: 'taxi', label: 'Taxi', dotClass: 'dot-egypt-taxi' },
        { key: 'tourist', label: 'Tourist / Limo', dotClass: 'dot-egypt-tourist' },
        { key: 'commercial', label: 'Commercial', dotClass: 'dot-egypt-commercial' }
      ],
      parse: parseEgypt,
      renderPlates: renderEgyptPlates,
      guide: {
        heading: 'How Egypt Plates Are Formed',
        intro: 'Egyptian plates show EGYPT | مصر in a colored top band, Eastern Arabic digits on the left, and isolated Arabic letters on the right (read right-to-left). Cairo cars use 3 digits + 3 letters; Giza uses 4 digits + 2 letters.',
        note: 'Uber, Careem, and InDrive cars in Egypt use regular Private (Light Blue header) plates—not Orange taxi plates.',
        numeralsHeading: 'Eastern Arabic Numerals (0–9)',
        tableHeading: 'Top Header Band Color',
        tableHeaders: ['Header Color', 'Vehicle Category', 'Common Sighting'],
        tableRows: [
          { badgeClass: 'badge-sky', badgeText: 'Light Blue', cells: ['Private Passenger Cars', 'Uber, Careem, InDrive rides'] },
          { badgeClass: 'badge-orange', badgeText: 'Orange', cells: ['Official Taxis', 'White / black street cabs'] },
          { badgeClass: 'badge-beige', badgeText: 'Beige', cells: ['Tourist / Limousine', 'Airport transfers & tour buses'] },
          { badgeClass: 'badge-private', badgeText: 'Red', cells: ['Trucks & Commercial', 'Cargo & utility vehicles'] },
          { badgeClass: 'badge-gray', badgeText: 'Gray', cells: ['Government & Public Bus', 'Official fleet vehicles'] }
        ],
        refHeading: 'Official Egyptian Arabic Plate Letters',
        refItems: EGYPT_LETTERS.map(function (l) {
          return { native: l.native, label: l.code + ' (' + l.name + ')' };
        })
      }
    },

    iran: {
      title: 'Iran Car Plate Visualizer',
      subtitle: 'Matching your Snapp or taxi in Iran? Convert Latin plate codes into Persian numerals and letters.',
      defaultInput: '12 B 345 11',
      placeholder: 'e.g. 12 B 345 11 or 22 T 456 11',
      digitsLabel: 'Main Digits in Persian',
      defaultType: 'auto',
      typeOptions: [
        { key: 'auto', label: 'Auto', dotClass: '' },
        { key: 'private', label: 'Private / Snapp', dotClass: 'dot-white' },
        { key: 'taxi', label: 'Taxi', dotClass: 'dot-yellow' },
        { key: 'government', label: 'Government', dotClass: 'dot-red' }
      ],
      parse: parseIran,
      renderPlates: renderIranPlates,
      guide: {
        heading: 'How Iran Plates Are Formed',
        intro: 'Iranian plates use a blue IR flag strip on the left, followed by 2 digits + 1 Persian letter + 3 digits, and a boxed 2-digit province code under ایران on the right (e.g. 12 B 345 11 → ۱۲ ب ۳۴۵ | ۱۱).',
        note: 'Snapp and Tapsi ride-hailing cars operate on White Private plates. Official city cabs use Yellow plates with the letter ت and "TAXI". Note that Persian 4 (۴), 5 (۵), and 6 (۶) differ slightly from Eastern Arabic digits.',
        numeralsHeading: 'Persian Numerals (0–9)',
        tableHeading: 'Plate Colors & Key Letters',
        tableHeaders: ['Plate Color', 'Letter Code', 'Vehicle Type'],
        tableRows: [
          { badgeClass: 'badge-white', badgeText: 'White', cells: ['ب، ج، د، س، ص، ط، ق، ل، م، ن، و، ه، ی', 'Private Cars & Snapp rides'] },
          { badgeClass: 'badge-yellow', badgeText: 'Yellow (TAXI)', cells: ['ت (T)', 'Official Taxis'] },
          { badgeClass: 'badge-yellow', badgeText: 'Yellow (Public)', cells: ['ع (AYN)', 'Buses, trucks & public transport'] },
          { badgeClass: 'badge-private', badgeText: 'Red', cells: ['الف (ALEF)', 'Government vehicles'] }
        ],
        refHeading: 'Common Persian Plate Letters',
        refItems: Object.keys(IRAN_LETTERS).map(function (k) {
          return { native: IRAN_LETTERS[k].native, label: IRAN_LETTERS[k].code + ' (' + IRAN_LETTERS[k].desc.split(' (')[0] + ')' };
        })
      }
    },

    bangladesh: {
      title: 'Bangladesh Car Plate Visualizer',
      subtitle: 'Spotting your Uber, Pathao, or taxi in Dhaka? Convert Latin BRTA plates into Bengali script.',
      defaultInput: 'DHAKA METRO GA 12 3456',
      placeholder: 'e.g. DHAKA METRO GA 12 3456',
      digitsLabel: 'Last 4 Digits in Bengali',
      defaultType: 'auto',
      typeOptions: [
        { key: 'auto', label: 'Auto', dotClass: '' },
        { key: 'private', label: 'Private / Uber', dotClass: 'dot-white' },
        { key: 'commercial', label: 'Commercial / Taxi', dotClass: 'dot-bd-green' }
      ],
      parse: parseBangladesh,
      renderPlates: renderBangladeshPlates,
      guide: {
        heading: 'How Bangladesh (BRTA) Plates Are Formed',
        intro: 'Digital BRTA plates have two lines inside a black border: City/Metro + Vehicle Class Letter on top (e.g. ঢাকা মেট্রো-গ), and a 2-digit series + 4-digit vehicle number below (e.g. ১২-৩৪৫৬).',
        note: 'Most Uber and Pathao sedans in Dhaka are registered as Private cars with White plates (commonly class গ / GA or ঘ / GHA). Commercial cabs and buses use Green plates.',
        numeralsHeading: 'Bengali Numerals (0–9)',
        tableHeading: 'Plate Color & Common Class Letters',
        tableHeaders: ['Plate Color', 'Class Letters', 'Vehicle Type'],
        tableRows: [
          { badgeClass: 'badge-white', badgeText: 'White (Black Border)', cells: ['ক (KA), খ (KHA), গ (GA), ঘ (GHA)', 'Private Cars, Sedans (Uber) & SUVs'] },
          { badgeClass: 'badge-white', badgeText: 'White (Black Border)', cells: ['চ (CHA), হ (HA), ল (LA)', 'Microbuses & Motorcycles (Pathao)'] },
          { badgeClass: 'badge-bd-green', badgeText: 'Green (Black Border)', cells: ['প (PA), জ (JA), ব (BA), ট (TA), ম (MA)', 'Commercial Taxis, Buses & Trucks'] }
        ],
        refHeading: 'Major City / Metro Prefixes',
        refItems: Object.keys(BD_REGIONS).map(function (k) {
          return { native: BD_REGIONS[k].native, label: BD_REGIONS[k].name };
        })
      }
    },

    myanmar: {
      title: 'Myanmar Car Plate Visualizer',
      subtitle: 'Reading traditional Burmese taxi, bike, or local vehicle plates? Convert Latin codes into Burmese script.',
      defaultInput: 'YGN 3 KA 4567',
      placeholder: 'e.g. YGN 3 KA 4567 or 34 YA 44226',
      digitsLabel: 'Last Digits in Burmese',
      defaultType: 'commercial',
      typeOptions: [
        { key: 'commercial', label: 'Taxi / Grab', dotClass: 'dot-red' },
        { key: 'private', label: 'Private', dotClass: 'dot-mm-black' },
        { key: 'tourist', label: 'Tourist', dotClass: 'dot-mm-blue' },
        { key: 'religious', label: 'Religious', dotClass: 'dot-yellow' }
      ],
      parse: parseMyanmar,
      renderPlates: renderMyanmarPlates,
      guide: {
        heading: 'How Myanmar Plates Are Formed',
        intro: 'Traditional Burmese plates show the Region (e.g. ရန်ကုန် for Yangon) or prefix on top, followed by a Burmese series letter and Burmese digits (e.g. ၃က-၄၅၆၇ or motorcycle format ၃၄ ယ ၄၄၂၂၆).',
        note: 'Color coding is the opposite of Nepal: Taxis & Grab cars use Red plates, while Private cars use Black plates. Note that newer post-2013 cars in Yangon increasingly use Latin plates (e.g. YGN 1A-1234), while motorcycles, legacy vehicles, and regional vehicles still use Burmese script.',
        numeralsHeading: 'Burmese Numerals (0–9)',
        tableHeading: 'Myanmar Plate Colors',
        tableHeaders: ['Plate Color', 'Vehicle Category', 'Notes'],
        tableRows: [
          { badgeClass: 'badge-private', badgeText: 'Red (White Text)', cells: ['Taxis / Grab / Commercial', 'All licensed hire vehicles'] },
          { badgeClass: 'badge-commercial', badgeText: 'Black (White Text)', cells: ['Private Vehicles', 'Personal cars & motorcycles'] },
          { badgeClass: 'badge-blue', badgeText: 'Blue (White Text)', cells: ['Tourist Vehicles', 'Licensed tour coaches & vans'] },
          { badgeClass: 'badge-yellow', badgeText: 'Yellow (Black Text)', cells: ['Religious Vehicles', 'Monastery & religious use'] }
        ],
        refHeading: 'Region Codes',
        refItems: Object.keys(MM_REGIONS).map(function (k) {
          return { native: MM_REGIONS[k].native, label: MM_REGIONS[k].code + ' (' + MM_REGIONS[k].name + ')' };
        })
      }
    }
  };

  // =========================================================
  // APPLICATION STATE
  // =========================================================
  const state = {
    activeCountry: 'nepal',
    countryInputs: {
      nepal: COUNTRIES.nepal.defaultInput,
      egypt: COUNTRIES.egypt.defaultInput,
      iran: COUNTRIES.iran.defaultInput,
      bangladesh: COUNTRIES.bangladesh.defaultInput,
      myanmar: COUNTRIES.myanmar.defaultInput
    },
    countryTypes: {
      nepal: COUNTRIES.nepal.defaultType,
      egypt: COUNTRIES.egypt.defaultType,
      iran: COUNTRIES.iran.defaultType,
      bangladesh: COUNTRIES.bangladesh.defaultType,
      myanmar: COUNTRIES.myanmar.defaultType
    },
    detailsOpen: false
  };

  // =========================================================
  // RENDERING LOGIC (SAFE DOM APIS ONLY)
  // =========================================================
  function renderTypeSwitch() {
    const switchWrap = document.getElementById('type-switch');
    if (!switchWrap) return;

    const cfg = COUNTRIES[state.activeCountry];
    const selectedType = state.countryTypes[state.activeCountry];

    switchWrap.replaceChildren();
    cfg.typeOptions.forEach(function (opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = opt.key === selectedType;
      btn.className = 'switch-btn' + (isActive ? ' active' : '');
      btn.setAttribute('data-type', opt.key);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', isActive ? 'true' : 'false');

      if (opt.dotClass) {
        const dot = document.createElement('span');
        dot.className = 'dot ' + opt.dotClass;
        btn.appendChild(dot);
      }

      const labelNode = document.createTextNode(opt.label);
      btn.appendChild(labelNode);

      btn.addEventListener('click', function () {
        state.countryTypes[state.activeCountry] = opt.key;
        renderTypeSwitch();
        renderOutput();
      });

      switchWrap.appendChild(btn);
    });
  }

  function renderCountryGuide() {
    const container = document.getElementById('country-guide-container');
    if (!container) return;

    const countryKey = state.activeCountry;
    const guide = COUNTRIES[countryKey].guide;
    const digitMap = DIGIT_MAPS[countryKey];

    container.replaceChildren();

    const h2 = document.createElement('h2');
    h2.textContent = guide.heading;
    container.appendChild(h2);

    const intro = document.createElement('p');
    intro.className = 'details-text';
    intro.textContent = guide.intro;
    container.appendChild(intro);

    if (guide.note) {
      const note = document.createElement('p');
      note.className = 'details-note';
      note.textContent = guide.note;
      container.appendChild(note);
    }

    // Numerals 0-9 Grid
    const numHeading = document.createElement('h3');
    numHeading.textContent = guide.numeralsHeading;
    container.appendChild(numHeading);

    const numGrid = document.createElement('div');
    numGrid.className = 'numerals-row';
    Object.keys(digitMap).forEach(function (digit) {
      const item = document.createElement('div');
      item.className = 'num-item';

      const nativeEl = document.createElement('span');
      nativeEl.className = 'num-deva';
      nativeEl.textContent = digitMap[digit];

      const latEl = document.createElement('span');
      latEl.className = 'num-latin';
      latEl.textContent = digit;

      item.appendChild(nativeEl);
      item.appendChild(latEl);
      numGrid.appendChild(item);
    });
    container.appendChild(numGrid);

    // Category / Color Table
    const tblHeading = document.createElement('h3');
    tblHeading.textContent = guide.tableHeading;
    container.appendChild(tblHeading);

    const tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';

    const table = document.createElement('table');
    table.className = 'simple-table';

    const thead = document.createElement('thead');
    const headTr = document.createElement('tr');
    guide.tableHeaders.forEach(function (hText) {
      const th = document.createElement('th');
      th.textContent = hText;
      headTr.appendChild(th);
    });
    thead.appendChild(headTr);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    guide.tableRows.forEach(function (row) {
      const tr = document.createElement('tr');

      const firstTd = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = 'badge ' + row.badgeClass;
      badge.textContent = row.badgeText;
      firstTd.appendChild(badge);
      tr.appendChild(firstTd);

      row.cells.forEach(function (cellText) {
        const td = document.createElement('td');
        td.textContent = cellText;
        tr.appendChild(td);
      });

      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    container.appendChild(tableWrap);

    // Regions / Letters Reference Grid
    if (guide.refItems && guide.refItems.length > 0) {
      const refHeading = document.createElement('h3');
      refHeading.textContent = guide.refHeading;
      container.appendChild(refHeading);

      const refGrid = document.createElement('div');
      refGrid.className = 'zones-grid';

      guide.refItems.forEach(function (ref) {
        const item = document.createElement('div');
        item.className = 'zone-item';

        const nativeSpan = document.createElement('span');
        nativeSpan.className = 'zone-deva';
        nativeSpan.textContent = ref.native;

        const labelSpan = document.createElement('span');
        labelSpan.textContent = ref.label;

        item.appendChild(nativeSpan);
        item.appendChild(labelSpan);
        refGrid.appendChild(item);
      });
      container.appendChild(refGrid);
    }
  }

  function renderOutput() {
    const countryKey = state.activeCountry;
    const cfg = COUNTRIES[countryKey];
    const rawInput = state.countryInputs[countryKey];
    const selectedType = state.countryTypes[countryKey];

    const parsed = cfg.parse(rawInput);
    const effectiveType = selectedType === 'auto' ? parsed.detectedType : selectedType;

    // 1. Key Digits Display
    const digitsDisplay = document.getElementById('last-digits-display');
    const digitsCaption = document.getElementById('last-digits-caption');
    if (digitsDisplay) {
      digitsDisplay.textContent = parsed.digitsDisplay;
    }
    if (digitsCaption) {
      digitsCaption.textContent = parsed.digitsCaption;
    }

    // 2. Plate Visuals
    const galleryEl = document.getElementById('plates-gallery');
    if (galleryEl) {
      galleryEl.replaceChildren();
      const plates = cfg.renderPlates(parsed, effectiveType);
      plates.forEach(function (itemSpec) {
        const item = document.createElement('div');
        item.className = 'plate-item';

        const caption = document.createElement('p');
        caption.className = 'image-caption';
        caption.textContent = itemSpec.caption;

        item.appendChild(itemSpec.element);
        item.appendChild(caption);
        galleryEl.appendChild(item);
      });
    }

    // 3. Character Transformation Tokens
    const tokensContainer = document.getElementById('tokens-container');
    if (tokensContainer) {
      tokensContainer.replaceChildren();
      parsed.breakdownTokens.forEach(function (tok) {
        const card = document.createElement('div');
        card.className = 'token-card';

        const role = document.createElement('span');
        role.className = 'token-role';
        role.textContent = tok.role;

        const pair = document.createElement('div');
        pair.className = 'token-pair';

        const lat = document.createElement('span');
        lat.className = 'token-latin';
        lat.textContent = tok.latin;

        const arr = document.createElement('span');
        arr.className = 'token-arrow';
        arr.textContent = '→';

        const nat = document.createElement('span');
        nat.className = 'token-deva';
        nat.textContent = tok.native;

        pair.appendChild(lat);
        pair.appendChild(arr);
        pair.appendChild(nat);

        const meaning = document.createElement('span');
        meaning.className = 'token-meaning';
        meaning.textContent = tok.meaning;

        card.appendChild(role);
        card.appendChild(pair);
        card.appendChild(meaning);
        tokensContainer.appendChild(card);
      });
    }
  }

  function switchCountry(countryKey, updateHash) {
    if (!COUNTRIES[countryKey]) return;
    state.activeCountry = countryKey;
    document.body.setAttribute('data-country', countryKey);

    const cfg = COUNTRIES[countryKey];

    // Update active tab states
    const tabBtns = document.querySelectorAll('.country-tab');
    tabBtns.forEach(function (btn) {
      const isMatch = btn.getAttribute('data-country') === countryKey;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });

    // Update header, subtitle, input, digits label
    const titleEl = document.getElementById('hero-title');
    if (titleEl) titleEl.textContent = cfg.title;

    const subtitleEl = document.getElementById('hero-subtitle');
    if (subtitleEl) subtitleEl.textContent = cfg.subtitle;

    const digitsLabelEl = document.getElementById('digits-section-label');
    if (digitsLabelEl) digitsLabelEl.textContent = cfg.digitsLabel;

    const inputEl = document.getElementById('plate-input');
    if (inputEl) {
      inputEl.value = state.countryInputs[countryKey];
      inputEl.placeholder = cfg.placeholder;
    }

    const errorEl = document.getElementById('input-error');
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.classList.add('hidden');
    }

    if (updateHash && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#' + countryKey);
    }

    renderTypeSwitch();
    renderCountryGuide();
    renderOutput();
  }

  function handleInputChange() {
    const inputEl = document.getElementById('plate-input');
    const errorEl = document.getElementById('input-error');
    if (!inputEl || !errorEl) return;

    if (inputEl.value.length > MAX_INPUT_LENGTH) {
      inputEl.value = inputEl.value.slice(0, MAX_INPUT_LENGTH);
    }

    if (!ALLOWED_INPUT_REGEX.test(inputEl.value)) {
      errorEl.textContent = 'Please enter letters and numbers only.';
      errorEl.classList.remove('hidden');
      state.countryInputs[state.activeCountry] = inputEl.value.replace(DISALLOWED_INPUT_REGEX, '');
    } else {
      errorEl.textContent = '';
      errorEl.classList.add('hidden');
      state.countryInputs[state.activeCountry] = inputEl.value;
    }

    renderOutput();
  }

  function init() {
    // Check URL hash for direct link to a country tab (e.g. #egypt)
    const hashCountry = (window.location.hash || '').replace('#', '').toLowerCase();
    const initialCountry = COUNTRIES[hashCountry] ? hashCountry : 'nepal';

    const tabBtns = document.querySelectorAll('.country-tab');
    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = btn.getAttribute('data-country');
        if (target && target !== state.activeCountry) {
          switchCountry(target, true);
        }
      });
    });

    const inputEl = document.getElementById('plate-input');
    if (inputEl) {
      inputEl.addEventListener('input', handleInputChange);
    }

    const clearBtn = document.getElementById('clear-btn');
    if (clearBtn && inputEl) {
      clearBtn.addEventListener('click', function () {
        inputEl.value = '';
        inputEl.focus();
        handleInputChange();
      });
    }

    const toggleDetailsBtn = document.getElementById('toggle-details-btn');
    const detailsPanel = document.getElementById('details-panel');
    if (toggleDetailsBtn && detailsPanel) {
      toggleDetailsBtn.addEventListener('click', function () {
        state.detailsOpen = !state.detailsOpen;
        detailsPanel.classList.toggle('hidden', !state.detailsOpen);
        toggleDetailsBtn.setAttribute('aria-expanded', state.detailsOpen ? 'true' : 'false');
        toggleDetailsBtn.textContent = state.detailsOpen ? 'Hide Details' : 'Show Details';
      });
    }

    switchCountry(initialCountry, false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
