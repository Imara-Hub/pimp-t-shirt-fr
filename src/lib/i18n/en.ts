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

/**
 * Every English text that can switch to Swahili. `{name}` marks a value filled in when shown.
 * Add a text here and in sw.ts; the build fails if Swahili is missing one.
 */
export const baseEn = {
  'lang.label': 'Language',
  'lang.en': 'English',
  'lang.sw': 'Kiswahili',

  'nav.main': 'Main',
  'nav.dashboard': 'Dashboard',
  'nav.reports': 'Reports',
  'nav.sell': 'Sell',
  'nav.sales': 'Sales',
  'nav.printOrders': 'Print orders',
  'nav.shifts': 'Shifts',
  'nav.customers': 'Customers',
  'nav.production': 'Production',
  'nav.products': 'Products',
  'nav.pricing': 'Print prices & fees',
  'nav.stock': 'Stock levels',
  'nav.stockHistory': 'Stock history',
  'nav.staff': 'Staff',
  'nav.activity': 'Activity',

  'role.OWNER': 'Owner',
  'role.MANAGER': 'Manager',
  'role.CASHIER': 'Cashier',
  'role.PRINT_OPERATOR': 'Print operator',

  'payment.CASH': 'Cash',
  'payment.MPESA': 'M-Pesa',
  'payment.MIXX_BY_YAS': 'Mixx by Yas',
  'payment.AIRTEL_MONEY': 'Airtel Money',
  'payment.HALOPESA': 'HaloPesa',
  'payment.BANK': 'Bank',

  'shell.openMenu': 'Open menu',
  'shell.accountMenu': 'Account menu',
  'shell.logOut': 'Log out',
  'shell.installApp': 'Install app',
  'shell.darkMode': 'Dark mode',
  'shell.lightMode': 'Light mode',
  'shell.offline': 'No internet. Sales and changes cannot be saved until it is back.',
  'shell.updateReady': 'A new version of the app is ready.',
  'shell.update': 'Update',
  'select.search': 'Search…',
  'select.noMatch': 'Nothing matches',
  'shell.tagline': 'T-shirts & DTF printing',
  'auth.brandLine': 'Sell shirts, take print orders and keep the stock right, all in one place.',

  'bell.title': 'Low stock',
  'bell.nothingLow': 'Low stock: nothing low',
  'bell.someLow': 'Low stock: {count} running low',
  'bell.allFine': 'Every size and colour is above its low-stock level.',
  'bell.out': 'Out',
  'bell.left': '{count} left',
  'bell.more': 'and {count} more',
  'bell.stockLink': 'Stock levels',

  'common.cancel': 'Cancel',

  'field.phone': 'Phone number',
  'field.pinLength': 'PIN length',
  'field.digits': '{count} digits',
  'field.show': 'Show {label}',
  'field.hide': 'Hide {label}',
  'field.digit': '{label} digit {index}',

  'login.eyebrow': 'Staff login',
  'login.title': 'Welcome back',
  'login.subtitle': 'Log in with your phone number and PIN.',
  'login.footer': 'Forgot your PIN? Ask the owner to reset it.',
  'login.pin': 'Enter PIN',
  'login.submit': 'Log in',
  'login.loading': 'Logging in…',
  'signup.eyebrow': 'Shop setup',
  'signup.title': 'Set up your shop',
  'signup.subtitle': 'Create the owner account. Staff come after.',
  'signup.name': 'Your name',
  'signup.namePlaceholder': 'Your full name',
  'signup.confirmPin': 'Confirm PIN',
  'signup.submit': 'Create account',
  'signup.loading': 'Creating account…',

  'sell.title': 'Sell',
  'sell.description': 'Add the shirts, take payment, and complete the sale.',
  'sell.sale': 'Sale',
  'sell.items': '{count} items',
  'sell.oneItem': '1 item',
  'sell.clear': 'Clear sale',
  'sell.emptyTitle': 'No shirts in this sale yet',
  'sell.emptyHint': 'Add shirts from what is on the shelf.',
  'sell.addShirt': 'Add shirt',
  'sell.total': 'Total',
  'sell.lineDetail': '{colour} · {size} · {price} each',
  'sell.noneLeft': 'None left now',
  'sell.onlyLeft': 'Only {count} left now',
  'sell.oneLess': 'One less {sku}',
  'sell.oneMore': 'One more {sku}',
  'sell.remove': 'Remove {sku}',
  'sell.toPay': 'Total to pay',
  'sell.paidBy': 'Paid by',
  'sell.split': 'Split payment',
  'sell.cashReceived': 'Cash received',
  'sell.exact': 'Exact',
  'sell.change': 'Change to give',
  'sell.short': 'Not enough cash: {amount} short',
  'sell.reference': 'Transaction ID (optional)',
  'sell.addCustomer': 'Add customer (optional)',
  'sell.customer': 'Customer',
  'sell.complete': 'Complete sale · {amount}',
  'sell.problemEmpty': 'Add a shirt first.',
  'sell.problemAmount': 'Enter an amount for each payment, or remove it.',
  'sell.problemRemaining': '{amount} still to pay.',
  'sell.problemOver': 'The payments are {amount} more than the total.',
  'sell.receiptTitle': 'Sale {number}',
  'sell.receiptHint': 'Completed. Hand the customer their shirts.',
  'sell.newSale': 'New sale',
  'sell.moreOnShelf': '{count} more on the shelf',
  'sell.lastOnes': 'The last ones on the shelf',
  'sell.onShelf': 'On the shelf now: {shirts} shirts ready to sell.',

  'add.title': 'Add shirt',
  'add.hint': 'Only shirts on the shelf are shown.',
  'add.submit': 'Add to sale',
  'add.submitAmount': 'Add to sale · {amount}',
  'add.empty': 'No shirts left on the shelf',
  'add.shirt': 'Shirt',
  'add.shirtDetail': '{code} · {colours} · {count} on the shelf',
  'add.choose': 'Choose a shirt',
  'add.colour': 'Colour',
  'add.size': 'Size',
  'add.sizeLeft': '{size}, {count} left',
  'add.left': '{count} left',
  'add.howMany': 'How many',
  'add.fewer': 'One fewer',
  'add.more': 'One more',
  'add.priceEach': 'Price each',
  'add.pickSize': 'Pick colour and size',

  'payment.title': 'Payment',
  'payment.number': 'Payment {index}',
  'payment.amount': 'Amount',
  'payment.removeRow': 'Remove payment {index}',
  'payment.referencePlaceholder': 'e.g. QK12AB34CD',

  'customer.find': 'Find customer',
  'customer.placeholder': 'Customer name or phone',
  'customer.addNew': 'Add new customer',
  'customer.remove': 'Remove customer',

  'receipt.each': '{amount} each',
  'receipt.total': 'Total',
  'receipt.change': 'Change given',
} as const;

/** Every text: the shell and till above, and each area's own. */
export const en = {
  ...baseEn,
  ...labels.en,
  ...production.en,
  ...activity.en,
  ...stock.en,
  ...catalogue.en,
  ...dashboard.en,
  ...reports.en,
  ...shifts.en,
  ...sales.en,
  ...printOrders.en,
  ...staff.en,
  ...columns.en,
};

export type MessageKey = keyof typeof en;
