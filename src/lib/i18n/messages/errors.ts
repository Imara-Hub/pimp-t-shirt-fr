/**
 * Swahili for the messages that come as English text: the form checks in lib/validation and the server's errors.
 * Matched whole, first word for word, then by pattern; anything else is shown as it came.
 */
const EXACT: Record<string, string> = {
  // Spreadsheet imports
  'Choose an Excel (.xlsx) or CSV file.': 'Chagua faili la Excel (.xlsx) au CSV.',
  'This Excel file could not be read. Save it again in Excel and try once more.':
    'Faili hili la Excel halikusomeka. Lihifadhi tena kwenye Excel kisha ujaribu tena.',
  'The file has no rows under its headings.': 'Faili halina mistari chini ya vichwa vyake.',
  'At most 999 rows in one file.': 'Mistari isiyozidi 999 kwenye faili moja.',
  // Server
  'Wrong PIN. After 5 wrong PINs in a row the account is locked: 15 minutes, then 1 hour, then 24 hours.':
    'PIN si sahihi. Baada ya PIN 5 zisizo sahihi mfululizo akaunti inafungwa: dakika 15, kisha saa 1, kisha saa 24.',
  'An Owner needs a phone number: their recovery code goes with it.':
    'Mmiliki anahitaji namba ya simu: msimbo wake wa kurejesha unaenda nayo.',
  'Too many attempts, try again in a minute.': 'Majaribio mengi mno, jaribu tena baada ya dakika moja.',
  'Owners and Managers need a 6-digit PIN': 'Wamiliki na Mameneja wanahitaji PIN ya tarakimu 6',
  'That is not your current PIN.': 'Hiyo si PIN yako ya sasa.',
  'That phone number and recovery code do not match an Owner.': 'Namba hiyo ya simu na msimbo wa kurejesha havilingani na Mmiliki yeyote.',
  'Enter your recovery code': 'Weka msimbo wako wa kurejesha',
  'Choose a PIN different from the one you have now.': 'Chagua PIN tofauti na uliyonayo sasa.',
  'Too many wrong PINs: the account is locked for now. Try again later.':
    'PIN zisizo sahihi zimezidi: akaunti imefungwa kwa sasa. Jaribu tena baadaye.',
  'This shift is already closed.': 'Zamu hii imeshafungwa.',
  'You must be logged in.': 'Lazima uingie kwanza.',
  'You do not have permission to do this.': 'Huna ruhusa ya kufanya hili.',
  'A user with this phone number already exists.': 'Tayari kuna mtumiaji mwenye namba hii ya simu.',
  'This link has expired or was already used. Ask the Owner for a new one.':
    'Kiungo hiki kimeisha muda au kimeshatumika. Muombe Mmiliki kiungo kipya.',
  'This link was already used, cancelled or has expired.': 'Kiungo hiki kimeshatumika, kimeghairiwa au kimeisha muda.',
  'Enter your phone number': 'Weka namba yako ya simu',
  'Invite not found.': 'Kiungo hakikupatikana.',
  'The shop is already set up. Log in instead.': 'Duka limeshaanzishwa. Ingia badala yake.',
  'The shop must keep at least one active Owner.': 'Duka lazima libaki na angalau Mmiliki mmoja anayefanya kazi.',
  'You cannot deactivate your own account.': 'Huwezi kuzima akaunti yako mwenyewe.',
  'This request id was already used by someone else.': 'Ombi hili limeshatumiwa na mtu mwingine.',
  'Design uploads are not set up. Paste a link to the design instead.':
    'Upakiaji wa miundo haujawekwa. Bandika kiungo cha muundo badala yake.',
  'Something went wrong.': 'Kuna tatizo limetokea.',
  'Unexpected error.': 'Hitilafu isiyotarajiwa.',
  'Cannot reach the server. Check your connection and try again.': 'Seva haipatikani. Angalia mtandao wako na ujaribu tena.',
  'Invalid input.': 'Taarifa si sahihi.',
  'Order not found.': 'Oda haikupatikana.',
  'Sale not found.': 'Mauzo hayakupatikana.',
  'Customer not found.': 'Mteja hakupatikana.',
  'User not found.': 'Mtumiaji hakupatikana.',
  'Product not found.': 'Bidhaa haikupatikana.',
  'Stock item not found.': 'Bidhaa ya stoo haikupatikana.',
  'Shift not found.': 'Zamu haikupatikana.',
  'Print job not found.': 'Kazi ya uchapishaji haikupatikana.',

  // Form checks
  'Phone number is required': 'Namba ya simu inahitajika',
  'Enter a valid phone number': 'Weka namba sahihi ya simu',
  'Enter a name': 'Weka jina',
  'Enter your name': 'Weka jina lako',
  'Enter the customer’s name': 'Weka jina la mteja',
  'Name must be at most 80 characters': 'Jina lisizidi herufi 80',
  'Note must be at most 200 characters': 'Maelezo yasizidi herufi 200',
  'Notes must be at most 200 characters': 'Maelezo yasizidi herufi 200',
  'Reason must be at most 200 characters': 'Sababu isizidi herufi 200',
  'Colour must be at most 30 characters': 'Rangi isizidi herufi 30',
  'PINs do not match': 'PIN hazilingani',
  'Say why, in at least 3 characters': 'Eleza sababu, kwa angalau herufi 3',
  'Enter a number': 'Weka namba',
  'That number is too large': 'Namba hiyo ni kubwa mno',
  'Enter at least 1': 'Weka angalau 1',
  'Enter how many': 'Weka idadi',
  'Enter how many arrived for at least one size': 'Weka idadi iliyofika kwa angalau saizi moja',
  'Enter how many of at least one size': 'Weka idadi ya angalau saizi moja',
  'Enter how many were spoiled': 'Weka idadi iliyoharibika',
  'Enter how many sheets': 'Weka idadi ya shiti',
  'At least 1 sheet': 'Angalau shiti 1',
  'At most 100%': 'Isizidi 100%',
  'Count the cash in the drawer and enter it': 'Hesabu pesa iliyo kwenye droo na uiweke',
  'Enter the colour': 'Weka rangi',
  'Choose a category': 'Chagua kundi',
  'Name must be at most 40 characters': 'Jina lisizidi herufi 40',
  'is not a known category': 'si kundi linalojulikana',
  'is already used by another category': 'tayari linatumiwa na kundi lingine',
  'Category not found.': 'Kundi halikupatikana.',
  'Enter the cost': 'Weka gharama',
  'Enter the selling price': 'Weka bei ya kuuza',
  'Enter the low-stock level': 'Weka kiwango cha stoo ndogo',
  'Enter the deposit share': 'Weka asilimia ya malipo ya awali',
  'Enter the design fee': 'Weka ada ya muundo',
  'Enter the rush fee': 'Weka ada ya haraka',
  'Pick a product': 'Chagua bidhaa',
  'Pick a shirt': 'Chagua fulana',
  'Pick a colour': 'Chagua rangi',
  'Add at least one colour': 'Ongeza angalau rangi moja',
  'List each colour only once': 'Andika kila rangi mara moja tu',
  'Pick the size': 'Chagua saizi',
  'Pick or add the customer': 'Chagua au ongeza mteja',
  'Pick the day it is due': 'Chagua siku ya kukabidhi',
  'Pick where the design goes': 'Chagua mahali muundo unapokaa',
  'Paste a web link (http or https)': 'Bandika kiungo cha mtandao (http au https)',
};

const PATTERNS: readonly [RegExp, (...parts: string[]) => string][] = [
  [
    /^(.+) is already on the team: add something to tell them apart, like a surname\.$/,
    (name) => `${name} tayari yupo kwenye timu: ongeza kitu cha kuwatofautisha, kama jina la ukoo.`,
  ],
  [/^(.+) is deactivated: reactivate them first\.$/, (name) => `${name} amesimamishwa: mrudishe kwanza.`],
  [/^Enter all (\d+) digits of the PIN$/, (n) => `Weka tarakimu zote ${n} za PIN`],
  [/^At most ([\d,]+) at a time$/, (n) => `Isizidi ${n} kwa mara moja`],
  [/^At most (\d+) sheets$/, (n) => `Isizidi shiti ${n}`],
  [/^At most (\d+) colours$/, (n) => `Isizidi rangi ${n}`],
  [/^(.+) is switched off$/, (name) => `${name} limezimwa`],
  [/^(.+) has stock records, so it cannot be removed\.$/, (names) => `${names} ina kumbukumbu za stoo, kwa hiyo haiwezi kuondolewa.`],
  [/^This product already has (\d+) colours\. Pick one of them\.$/, (n) => `Bidhaa hii tayari ina rangi ${n}. Chagua moja kati yake.`],
  [/^That is already the count \(([\d,]+)\)$/, (n) => `Hiyo tayari ndiyo idadi (${n})`],
  [/^The order has only (\d+) (\S+)$/, (n, size) => `Oda ina ${size} ${n} tu`],
  [/^(\S+) is already paid in full\.$/, (number) => `${number} imeshalipwa yote.`],
  [/^(\S+) is already refunded\.$/, (number) => `${number} imeshalipwa marejesho.`],
  [/^(\S+) is already collected\.$/, (number) => `${number} imeshachukuliwa.`],
  [/^(\S+) is cancelled\.$/, (number) => `${number} imesitishwa.`],
  [/^(\S+) is already being printed, so it cannot be cancelled\.$/, (number) => `${number} tayari inachapishwa, haiwezi kusitishwa.`],
  [/^(\S+) is not ready yet, so it cannot be collected\.$/, (number) => `${number} bado haiko tayari, haiwezi kuchukuliwa.`],
  [/^This number already belongs to (.+)\.$/, (name) => `Namba hii tayari ni ya ${name}.`],
  [/^(.+) is no longer sold\.$/, (name) => `${name} haiuzwi tena.`],
  [/^Payments add up to (\d+) but the (sale|order) is (\d+)\.$/, (paid, _kind, total) => `Malipo ni ${paid} lakini jumla ni ${total}.`],
  [/^Take at least the deposit of (\d+); (\d+) was entered\.$/, (deposit, entered) => `Pokea angalau malipo ya awali ya ${deposit}; umeweka ${entered}.`],
  [/^Only (\d+) is left to pay, but (\d+) was entered\.$/, (left, entered) => `Imebaki ${left} tu kulipwa, lakini umeweka ${entered}.`],
];

/** `message` in Swahili when it is one we know, otherwise null. */
export function swahiliMessage(message: string): string | null {
  const exact = EXACT[message];
  if (exact) return exact;
  for (const [pattern, render] of PATTERNS) {
    const match = pattern.exec(message);
    if (match) return render(...match.slice(1));
  }
  return null;
}
