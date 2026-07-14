// Пул случайных «сингапурских» держателей и адресов для отображения в
// реквизитах виртуальных карт. Данные синтетические — используются только
// на UI-стороне; CardsPro привязывает к карте свои данные, эти показывают
// юзеру что подставлять в форму при оплате.

const SG_FIRST = [
  // Anglo-Christian имена, распространённые среди вестернизированных
  // китайских/перанаканских семей и среди экспатов в Сингапуре.
  'DANIEL', 'MICHAEL', 'JONATHAN', 'DAVID', 'JAMES', 'ANDREW', 'BRIAN',
  'KEVIN', 'SEAN', 'PATRICK', 'MARK', 'ADAM', 'JOSEPH', 'RYAN', 'LUCAS',
  'MATTHEW', 'NICHOLAS', 'BENJAMIN', 'CHRISTOPHER', 'ALEXANDER',
  'JASON', 'STEPHEN', 'EDWARD', 'GABRIEL', 'JUSTIN',
  'SAMUEL', 'JEREMY', 'NATHANIEL', 'DOMINIC', 'VICTOR',
  'ROBERT', 'RAYMOND', 'FRANCIS', 'EUGENE', 'BERNARD',
  'ETHAN', 'AARON', 'ELIJAH', 'OLIVER', 'NOAH',
  'HENRY', 'GEORGE', 'WILLIAM', 'THOMAS', 'ANTHONY',
  'MARTIN', 'IGNATIUS', 'AUGUSTINE', 'VINCENT', 'JOSHUA',
  'CALEB', 'ISAAC', 'NATHAN', 'JONAH', 'ARTHUR',
  'JEROME', 'FREDERICK', 'KENNETH', 'HAROLD', 'TIMOTHY',
  'PAUL', 'PETER', 'PHILIP', 'JOHN', 'SIMON',
  'TERRENCE', 'LEONARD', 'CLEMENT', 'ALVIN', 'BRYAN',
  'DERRICK', 'JEFFREY', 'KENNY', 'RAYMOND', 'WILSON',
];

const SG_MIDDLE = [
  // Китайские слога-«огласовки», встречаются как часть данного имени.
  'WEI', 'JIA', 'KOK', 'BOON', 'CHIN', 'SENG', 'KIAN', 'TAT', 'YONG',
  'HONG', 'WEN', 'JUN', 'XIAN', 'KAI', 'HAO',
  'SHAN', 'ZHEN', 'YING', 'MING', 'PENG',
  'YI', 'ZHI', 'FENG', 'LIANG', 'GUAN',
  'CHEE', 'TIONG', 'HOCK', 'KOON', 'BEE',
  'MUI', 'LIAN', 'CHOON', 'KEONG', 'JIN',
  'RUI', 'ZHENG', 'TONG', 'SOON', 'HUAT',
  'YAU', 'KENG', 'NAM', 'TIK', 'SHENG',
  'GUO', 'BIN', 'CHEONG', 'MENG', 'KIAT',
  'SUN', 'XIN', 'CHENG', 'QUAN', 'SHU',
  'WAH', 'BAO', 'CHENG', 'JING', 'HUI',
  'YUE', 'QIN', 'WEN', 'YAO', 'NING',
];

const SG_LAST = [
  // Самые частые сингапурские/китайские фамилии (диалекты Hokkien,
  // Teochew, Cantonese).
  'TAN', 'LIM', 'WONG', 'LEE', 'NG', 'GOH', 'CHAN', 'CHENG', 'TEO',
  'KOH', 'ONG', 'SIM', 'YEO', 'SOH', 'TAY', 'LOH', 'TOH', 'HENG',
  'FOO', 'QUEK', 'CHUA', 'CHONG', 'CHEW', 'LAU', 'LEONG',
  'ANG', 'CHAY', 'CHIN', 'FONG', 'HO',
  'KHO', 'LAI', 'LIANG', 'LIONG', 'LOW',
  'MOH', 'NEO', 'PANG', 'PEH', 'SEAH',
  'SIA', 'SIEW', 'TAM', 'TANG', 'THAM',
  'WEE', 'WOO', 'YAP', 'YONG', 'YUEN',
  'ZHOU', 'ZHUO', 'KWAN', 'CHIA', 'TSE',
  'KEE', 'LEE', 'SOH', 'GAY', 'POH',
  'YEW', 'KOON', 'CHOO', 'TIANG', 'CHEAM',
  'BOEY', 'BANG', 'CHEAH', 'CHEUNG', 'CHOW',
  'CHOY', 'CHUNG', 'FAN', 'GAN', 'HAN',
  'HSU', 'HU', 'HUANG', 'KAM', 'KAO',
];

// Реальные форматы адресов: HDB-кварталы с блоком/юнитом + улица + 6-зн почтовый.
// Постал-коды соответствуют реальным районам Сингапура (округа 01-82).
const SG_ADDRESSES = [
  // ── HDB-кварталы (массовое жильё, формат "Blk NNN #FF-UUU") ──
  // Ang Mo Kio (56)
  'Blk 123 #04-56, Ang Mo Kio Avenue 3, Singapore 560123',
  'Blk 567 #08-321, Ang Mo Kio Avenue 4, Singapore 560567',
  'Blk 234 #11-89, Ang Mo Kio Avenue 10, Singapore 560234',
  'Blk 698 #03-12, Ang Mo Kio Avenue 8, Singapore 560698',
  // Bishan (57)
  'Blk 88 #12-345, Bishan Street 13, Singapore 570088',
  'Blk 256 #09-78, Bishan Street 22, Singapore 570256',
  'Blk 145 #16-201, Bishan Street 11, Singapore 570145',
  // Toa Payoh (31, 32)
  'Blk 211 #07-89, Toa Payoh Lorong 8, Singapore 310211',
  'Blk 19 #14-132, Toa Payoh Lorong 7, Singapore 310019',
  'Blk 87 #05-432, Toa Payoh Central, Singapore 311087',
  // Tampines (52)
  'Blk 45 #09-12, Tampines Street 41, Singapore 520045',
  'Blk 873 #15-441, Tampines Street 86, Singapore 528873',
  'Blk 162 #11-77, Tampines Street 12, Singapore 521162',
  'Blk 411 #04-208, Tampines Avenue 9, Singapore 520411',
  // Jurong West (64)
  'Blk 762 #15-201, Jurong West Street 75, Singapore 640762',
  'Blk 504 #07-198, Jurong West Street 51, Singapore 640504',
  'Blk 921 #19-441, Jurong West Street 91, Singapore 640921',
  // Clementi (12)
  'Blk 304 #06-110, Clementi Avenue 4, Singapore 120304',
  'Blk 449 #10-78, Clementi Avenue 3, Singapore 120449',
  // Bedok (46)
  'Blk 17 #03-77, Bedok South Road, Singapore 460017',
  'Blk 542 #08-219, Bedok North Street 3, Singapore 460542',
  'Blk 88 #14-332, Bedok Reservoir Road, Singapore 470088',
  // Hougang (53)
  'Blk 528 #11-432, Hougang Avenue 6, Singapore 530528',
  'Blk 211 #06-89, Hougang Street 21, Singapore 530211',
  'Blk 470 #15-220, Hougang Avenue 8, Singapore 530470',
  // Pasir Ris (51)
  'Blk 92 #05-21, Pasir Ris Street 13, Singapore 510092',
  'Blk 738 #11-356, Pasir Ris Drive 10, Singapore 510738',
  // Bukit Batok (65)
  'Blk 250 #08-99, Bukit Batok East Avenue 5, Singapore 650250',
  'Blk 444 #14-220, Bukit Batok West Avenue 6, Singapore 650444',
  'Blk 161 #07-128, Bukit Batok Street 11, Singapore 650161',
  // Yishun (76)
  'Blk 670 #16-432, Yishun Avenue 4, Singapore 760670',
  'Blk 152 #03-89, Yishun Ring Road, Singapore 760152',
  'Blk 813 #11-227, Yishun Street 81, Singapore 760813',
  // Punggol (82)
  'Blk 119 #07-218, Punggol Field, Singapore 820119',
  'Blk 333 #14-101, Punggol Walk, Singapore 820333',
  'Blk 271 #09-440, Punggol Central, Singapore 820271',
  // Sengkang (54, 79)
  'Blk 432 #11-104, Sengkang West Avenue, Singapore 791432',
  'Blk 211 #15-321, Sengkang East Way, Singapore 540211',
  'Blk 277 #04-89, Sengkang East Road, Singapore 540277',
  // Choa Chu Kang (68)
  'Blk 681 #08-411, Choa Chu Kang Street 53, Singapore 680681',
  'Blk 472 #13-220, Choa Chu Kang North 6, Singapore 689820',
  // Woodlands (73)
  'Blk 332 #07-178, Woodlands Avenue 1, Singapore 730332',
  'Blk 887 #12-432, Woodlands Street 83, Singapore 731887',
  // Sembawang (75)
  'Blk 105 #04-220, Sembawang Drive, Singapore 750105',
  // Geylang (38, 39, 41)
  'Blk 21 #06-89, Geylang Lorong 17, Singapore 380021',
  'Blk 110 #11-302, Geylang Bahru, Singapore 330110',

  // ── Office / commercial / shophouses ──
  '188 Race Course Road, #03-12, Singapore 218627',
  '50 Tras Street, #14-08 Tras Plaza, Singapore 078993',
  '321 Orchard Road, #07-04 Orchard Building, Singapore 238866',
  '12 Marina Boulevard, #18-25 Marina Bay Financial Centre, Singapore 018982',
  '63 Robinson Road, #09-12 Afro-Asia I Mark, Singapore 068894',
  '101 Cecil Street, #21-08 Tong Eng Building, Singapore 069533',
  '8 Eu Tong Sen Street, #15-89 The Central, Singapore 059818',
  '14 Mohamed Sultan Road, #02-05, Singapore 238963',
  '300 Tiong Bahru Road, #06-12 Tiong Bahru Plaza, Singapore 168732',
  '110 Killiney Road, #04-03 Killiney Court, Singapore 239547',
  '55 Newton Road, #08-77 Revenue House, Singapore 307987',
  '391 Orchard Road, #12-04 Ngee Ann City Tower B, Singapore 238873',
  '1 Raffles Place, #20-61 One Raffles Place, Singapore 048616',
  '6 Battery Road, #15-08, Singapore 049909',
  '152 Beach Road, #25-08 Gateway East, Singapore 189721',
  '60 Anson Road, #07-12 Mapletree Anson, Singapore 079914',
  '38 Beach Road, #17-04 South Beach Tower, Singapore 189767',
  '9 Battery Road, #21-01 Straits Trading Building, Singapore 049910',
  '20 Cecil Street, #14-22 PLUS, Singapore 049705',
  '80 Robinson Road, #08-04, Singapore 068898',
  '78 Shenton Way, #11-25, Singapore 079120',
  '5 Shenton Way, #18-09 UIC Building, Singapore 068808',
  '7 Temasek Boulevard, #44-01 Suntec Tower One, Singapore 038987',
  '3 Fraser Street, #05-22 DUO Tower, Singapore 189352',
  '10 Anson Road, #28-16 International Plaza, Singapore 079903',
  '79 Anson Road, #20-04, Singapore 079906',
  '111 Somerset Road, #07-22 TripleOne Somerset, Singapore 238164',
  '450 Alexandra Road, #11-08 Fragrance Empire Building, Singapore 119960',

  // ── Condos / residential street addresses ──
  '1 Bukit Timah Road, #18-08 The Concourse, Singapore 569887',
  '23 Toh Tuck Road, #05-12 Signature Park, Singapore 596718',
  '8 Marina View, #32-04 Asia Square Tower 1, Singapore 018960',
  '88 Holland Hill, #14-21, Singapore 278757',
  '15 Devonshire Road, #06-03, Singapore 239850',
  '45 Cuscaden Road, #20-12 The Marq, Singapore 249745',
  '17A Cantonment Road, #02-04, Singapore 089740',
  '202 Pasir Panjang Road, #11-08 The Interlace, Singapore 118576',
  '5 Stevens Road, #15-09, Singapore 257818',
  '88 Telok Blangah Road, #07-12 Reflections at Keppel Bay, Singapore 098748',
];

// Простой детерминированный хэш — даёт стабильное число для одной и
// той же входной строки (id карты). Не криптограф, но для индекса в
// массиве более чем достаточно.
function hash32(str) {
  let h = 2166136261 >>> 0; // FNV-1a basis
  const s = String(str ?? '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Каждое из трёх слов имени берём с разным «солёным» сидом, чтобы у
// карт с похожими id (например 8490 и 8491) ФИО различались сильнее,
// а не отличались одной буквой.
function pick(arr, seed) {
  return arr[seed % arr.length];
}

export function cardholderForId(cardId) {
  const h = hash32(cardId);
  const first  = pick(SG_FIRST,  h);
  const middle = pick(SG_MIDDLE, hash32('m:' + cardId));
  const last   = pick(SG_LAST,   hash32('l:' + cardId));
  return `${first} ${middle} ${last}`;
}

export function addressForId(cardId) {
  const h = hash32('a:' + cardId);
  return pick(SG_ADDRESSES, h);
}

// Извлечь шестизначный почтовый индекс из конца сингапурского адреса.
// Все адреса в пуле оканчиваются на "Singapore NNNNNN".
export function postalCodeForId(cardId) {
  const m = addressForId(cardId).match(/(\d{6})\s*$/);
  return m ? m[1] : '';
}

// Сингапурский мобильный: +65, 8 цифр, первая 8 или 9 (мобильные префиксы).
// Генерим детерминированно от id карты, формат "+65 NXXX XXXX".
export function phoneForId(cardId) {
  const h1 = hash32('p1:' + cardId);
  const h2 = hash32('p2:' + cardId);
  const firstDigit = (h1 & 1) === 0 ? 9 : 8;
  // Берём 7 младших цифр из произведения двух хешей, нулями добиваем слева
  const combined = ((h1 ^ Math.imul(h2, 31)) >>> 0).toString().padStart(7, '0').slice(-7);
  const part1 = firstDigit + combined.slice(0, 3);
  const part2 = combined.slice(3);
  return `+65 ${part1} ${part2}`;
}
