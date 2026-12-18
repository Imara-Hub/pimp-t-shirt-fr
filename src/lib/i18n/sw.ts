import type { baseEn, MessageKey } from './en';
import { activity } from './messages/activity';
import { catalogue } from './messages/catalogue';
import { columns } from './messages/columns';
import { dashboard } from './messages/dashboard';
import { labels } from './messages/labels';
import { printOrders } from './messages/print-orders';
import { production } from './messages/production';
import { reports } from './messages/reports';
import { sales } from './messages/sales';
import { shifts } from './messages/shifts';
import { staff } from './messages/staff';
import { stock } from './messages/stock';

/** Swahili for every text in en.ts. A missing key fails the build. */
const baseSw: Record<keyof typeof baseEn, string> = {
  'lang.label': 'Lugha',
  'lang.en': 'English',
  'lang.sw': 'Kiswahili',

  'nav.main': 'Menyu kuu',
  'nav.dashboard': 'Dashibodi',
  'nav.reports': 'Ripoti',
  'nav.sell': 'Uza',
  'nav.sales': 'Mauzo',
  'nav.printOrders': 'Oda za uchapishaji',
  'nav.shifts': 'Zamu',
  'nav.customers': 'Wateja',
  'nav.production': 'Uzalishaji',
  'nav.products': 'Bidhaa',
  'nav.pricing': 'Bei za uchapishaji na ada',
  'nav.stock': 'Stoo',
  'nav.stockHistory': 'Historia ya stoo',
  'nav.staff': 'Wafanyakazi',
  'nav.activity': 'Shughuli',

  'role.OWNER': 'Mmiliki',
  'role.MANAGER': 'Meneja',
  'role.CASHIER': 'Keshia',
  'role.PRINT_OPERATOR': 'Mchapishaji',

  'payment.CASH': 'Taslimu',
  'payment.MPESA': 'M-Pesa',
  'payment.MIXX_BY_YAS': 'Mixx by Yas',
  'payment.AIRTEL_MONEY': 'Airtel Money',
  'payment.HALOPESA': 'HaloPesa',
  'payment.BANK': 'Benki',

  'shell.openMenu': 'Fungua menyu',
  'shell.accountMenu': 'Menyu ya akaunti',
  'shell.logOut': 'Toka',

  'bell.title': 'Stoo inaisha',
  'bell.nothingLow': 'Stoo: hakuna kinachoisha',
  'bell.someLow': 'Stoo: {count} vinaisha',
  'bell.allFine': 'Kila saizi na rangi iko juu ya kiwango cha chini.',
  'bell.out': 'Imeisha',
  'bell.left': 'Zimebaki {count}',
  'bell.more': 'na {count} zaidi',
  'bell.stockLink': 'Stoo',

  'common.cancel': 'Ghairi',

  'field.phone': 'Namba ya simu',
  'field.pinLength': 'Urefu wa PIN',
  'field.digits': 'Tarakimu {count}',
  'field.show': 'Onyesha {label}',
  'field.hide': 'Ficha {label}',
  'field.digit': '{label} tarakimu {index}',

  'login.eyebrow': 'Kuingia kwa wafanyakazi',
  'login.title': 'Karibu tena',
  'login.subtitle': 'Ingia kwa namba yako ya simu na PIN.',
  'login.footer': 'Umesahau PIN? Muombe mmiliki aibadilishe.',
  'login.pin': 'Weka PIN',
  'login.submit': 'Ingia',
  'login.loading': 'Inaingia…',
  'signup.eyebrow': 'Kuanzisha duka',
  'signup.title': 'Anzisha duka lako',
  'signup.subtitle': 'Fungua akaunti ya mmiliki. Wafanyakazi wanafuata baadaye.',
  'signup.name': 'Jina lako',
  'signup.namePlaceholder': 'Jina lako kamili',
  'signup.confirmPin': 'Thibitisha PIN',
  'signup.submit': 'Fungua akaunti',
  'signup.loading': 'Inafungua akaunti…',

  'sell.title': 'Uza',
  'sell.description': 'Ongeza fulana, pokea malipo, kisha kamilisha mauzo.',
  'sell.sale': 'Mauzo',
  'sell.items': 'Bidhaa {count}',
  'sell.oneItem': 'Bidhaa 1',
  'sell.clear': 'Futa mauzo',
  'sell.emptyTitle': 'Bado hakuna fulana kwenye mauzo haya',
  'sell.emptyHint': 'Ongeza fulana kutoka zilizopo stoo.',
  'sell.addShirt': 'Ongeza fulana',
  'sell.total': 'Jumla',
  'sell.lineDetail': '{colour} · {size} · {price}',
  'sell.noneLeft': 'Hakuna iliyobaki sasa',
  'sell.onlyLeft': 'Zimebaki {count} tu sasa',
  'sell.oneLess': 'Punguza moja {sku}',
  'sell.oneMore': 'Ongeza moja {sku}',
  'sell.remove': 'Ondoa {sku}',
  'sell.toPay': 'Jumla ya kulipa',
  'sell.paidBy': 'Amelipa kwa',
  'sell.split': 'Gawa malipo',
  'sell.cashReceived': 'Pesa taslimu uliyopokea',
  'sell.exact': 'Kamili',
  'sell.change': 'Chenji ya kurudisha',
  'sell.short': 'Pesa haitoshi: imepungua {amount}',
  'sell.reference': 'Namba ya muamala (si lazima)',
  'sell.addCustomer': 'Ongeza mteja (si lazima)',
  'sell.customer': 'Mteja',
  'sell.complete': 'Kamilisha mauzo · {amount}',
  'sell.problemEmpty': 'Ongeza fulana kwanza.',
  'sell.problemAmount': 'Weka kiasi kwa kila malipo, au uyaondoe.',
  'sell.problemRemaining': 'Bado {amount} kulipwa.',
  'sell.problemOver': 'Malipo yamezidi jumla kwa {amount}.',
  'sell.receiptTitle': 'Mauzo {number}',
  'sell.receiptHint': 'Imekamilika. Mpe mteja fulana zake.',
  'sell.newSale': 'Mauzo mapya',

  'add.title': 'Ongeza fulana',
  'add.hint': 'Zinaonyeshwa fulana zilizopo stoo tu.',
  'add.submit': 'Weka kwenye mauzo',
  'add.submitAmount': 'Weka kwenye mauzo · {amount}',
  'add.empty': 'Hakuna fulana iliyobaki stoo',
  'add.shirt': 'Fulana',
  'add.choose': 'Chagua fulana',
  'add.colour': 'Rangi',
  'add.size': 'Saizi',
  'add.sizeLeft': '{size}, zimebaki {count}',
  'add.left': 'Zimebaki {count}',
  'add.howMany': 'Ngapi',
  'add.fewer': 'Punguza moja',
  'add.more': 'Ongeza moja',
  'add.priceEach': 'Bei ya moja',
  'add.pickSize': 'Chagua rangi na saizi',

  'payment.title': 'Malipo',
  'payment.number': 'Malipo {index}',
  'payment.amount': 'Kiasi',
  'payment.removeRow': 'Ondoa malipo {index}',
  'payment.referencePlaceholder': 'mf. QK12AB34CD',

  'customer.find': 'Tafuta mteja',
  'customer.placeholder': 'Jina la mteja au simu',
  'customer.addNew': 'Ongeza mteja mpya',
  'customer.remove': 'Ondoa mteja',

  'receipt.each': '{amount} kila moja',
  'receipt.total': 'Jumla',
  'receipt.change': 'Chenji iliyotolewa',
};

export const sw: Record<MessageKey, string> = {
  ...baseSw,
  ...labels.sw,
  ...production.sw,
  ...activity.sw,
  ...stock.sw,
  ...catalogue.sw,
  ...dashboard.sw,
  ...reports.sw,
  ...shifts.sw,
  ...sales.sw,
  ...printOrders.sw,
  ...staff.sw,
  ...columns.sw,
};
