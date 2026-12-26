/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  query AuditLog($filter: AuditLogFilter, $first: Int, $offset: Int!) {\n    auditLog(filter: $filter, first: $first, offset: $offset) {\n      items {\n        id\n        actorName\n        action\n        entityType\n        entityId\n        changes {\n          field\n          from\n          to\n        }\n        reason\n        createdAt\n      }\n      total\n    }\n  }\n": typeof types.AuditLogDocument,
    "\n  query AuditNames {\n    users {\n      id\n      name\n    }\n    products(includeInactive: true) {\n      id\n      name\n      code\n    }\n  }\n": typeof types.AuditNamesDocument,
    "\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      expiresAt\n      user {\n        id\n      }\n    }\n  }\n": typeof types.LoginDocument,
    "\n  query LoginNames {\n    loginNames {\n      id\n      name\n    }\n  }\n": typeof types.LoginNamesDocument,
    "\n  query Me {\n    me {\n      id\n      name\n      phone\n      role\n      mustChangePin\n      hasRecoveryCode\n    }\n  }\n": typeof types.MeDocument,
    "\n  mutation SignUpOwner($input: SignUpOwnerInput!) {\n    signUpOwner(input: $input) {\n      expiresAt\n      recoveryCode\n      user {\n        id\n      }\n    }\n  }\n": typeof types.SignUpOwnerDocument,
    "\n  mutation ChangeMyPin($input: ChangeMyPinInput!) {\n    changeMyPin(input: $input) {\n      expiresAt\n      user {\n        id\n        mustChangePin\n      }\n    }\n  }\n": typeof types.ChangeMyPinDocument,
    "\n  query SetupStatus {\n    setupStatus {\n      needsSetup\n    }\n  }\n": typeof types.SetupStatusDocument,
    "\n  mutation RecoverOwnerPin($input: RecoverOwnerPinInput!) {\n    recoverOwnerPin(input: $input) {\n      expiresAt\n      recoveryCode\n      user {\n        id\n      }\n    }\n  }\n": typeof types.RecoverOwnerPinDocument,
    "\n  mutation NewRecoveryCode($pin: String!) {\n    newRecoveryCode(pin: $pin)\n  }\n": typeof types.NewRecoveryCodeDocument,
    "\n  fragment ProductFields on Product {\n    id\n    name\n    type\n    category {\n      id\n      name\n      active\n    }\n    colours {\n      name\n      key\n      hex\n    }\n    code\n    price\n    cost\n    lowStockLevel\n    active\n  }\n": typeof types.ProductFieldsFragmentDoc,
    "\n  query Products($search: String, $type: ProductType, $includeInactive: Boolean) {\n    products(search: $search, type: $type, includeInactive: $includeInactive) {\n      ...ProductFields\n    }\n  }\n": typeof types.ProductsDocument,
    "\n  query Categories($includeInactive: Boolean) {\n    categories(includeInactive: $includeInactive) {\n      id\n      name\n      active\n    }\n  }\n": typeof types.CategoriesDocument,
    "\n  mutation CreateCategory($input: CreateCategoryInput!) {\n    createCategory(input: $input) {\n      id\n      name\n      active\n    }\n  }\n": typeof types.CreateCategoryDocument,
    "\n  mutation UpdateCategory($id: ID!, $input: UpdateCategoryInput!) {\n    updateCategory(id: $id, input: $input) {\n      id\n      name\n      active\n    }\n  }\n": typeof types.UpdateCategoryDocument,
    "\n  mutation CreateProduct($input: CreateProductInput!) {\n    createProduct(input: $input) {\n      ...ProductFields\n    }\n  }\n": typeof types.CreateProductDocument,
    "\n  mutation UpdateProduct($id: ID!, $input: UpdateProductInput!) {\n    updateProduct(id: $id, input: $input) {\n      ...ProductFields\n    }\n  }\n": typeof types.UpdateProductDocument,
    "\n  query Pricing {\n    pricingSettings {\n      designFee\n      rushFee\n    }\n  }\n": typeof types.PricingDocument,
    "\n  mutation UpdateFees($input: UpdatePricingSettingsInput!) {\n    updatePricingSettings(input: $input) {\n      designFee\n      rushFee\n    }\n  }\n": typeof types.UpdateFeesDocument,
    "\n  mutation ImportProducts($input: ImportProductsInput!) {\n    importProducts(input: $input) {\n      created {\n        ...ProductFields\n      }\n      skipped\n    }\n  }\n": typeof types.ImportProductsDocument,
    "\n  fragment CustomerFields on Customer {\n    id\n    name\n    phone\n    note\n  }\n": typeof types.CustomerFieldsFragmentDoc,
    "\n  query Customers($search: String, $first: Int!, $offset: Int!) {\n    customers(search: $search, first: $first, offset: $offset) {\n      items {\n        ...CustomerFields\n      }\n      total\n    }\n  }\n": typeof types.CustomersDocument,
    "\n  mutation CreateCustomer($input: CreateCustomerInput!) {\n    createCustomer(input: $input) {\n      ...CustomerFields\n    }\n  }\n": typeof types.CreateCustomerDocument,
    "\n  mutation UpdateCustomer($id: ID!, $input: UpdateCustomerInput!) {\n    updateCustomer(id: $id, input: $input) {\n      ...CustomerFields\n    }\n  }\n": typeof types.UpdateCustomerDocument,
    "\n  query CustomerSummary {\n    customerSummary {\n      total\n      newThisMonth\n      owingCount\n      owingTotal\n    }\n  }\n": typeof types.CustomerSummaryDocument,
    "\n  query DashboardToday($input: ReportInput!) {\n    report(input: $input) {\n      from\n      to\n      shirtsSold\n      biggestSale\n      topSellers {\n        productName\n        quantity\n      }\n      byHour {\n        hour\n        salesCount\n      }\n    }\n  }\n": typeof types.DashboardTodayDocument,
    "\n  query UploadsEnabled {\n    uploadsEnabled\n  }\n": typeof types.UploadsEnabledDocument,
    "\n  mutation SignUpload {\n    signUpload {\n      uploadUrl\n      apiKey\n      timestamp\n      folder\n      allowedFormats\n      signature\n      maxBytes\n    }\n  }\n": typeof types.SignUploadDocument,
    "\n  fragment PrintOrderFields on PrintOrder {\n    id\n    number\n    status\n    stage\n    overdue\n    readyAt\n    uncollected\n    collected {\n      actorName\n      at\n    }\n    customer {\n      id\n      name\n      phone\n      balanceOwed\n    }\n    productName\n    colour\n    placements {\n      position\n      printSize\n    }\n    designUrl\n    notes\n    dueDate\n    rush\n    depositPercent\n    depositDue\n    lines {\n      kind\n      size\n      sku\n      quantity\n      unitPrice\n      lineTotal\n    }\n    shirtCount\n    total\n    paid\n    balance\n    payments {\n      method\n      amount\n      reference\n      cashierName\n      paidAt\n    }\n    cancellation {\n      reason\n      actorName\n      refunds {\n        method\n        amount\n      }\n      cancelledAt\n    }\n    createdByName\n    createdAt\n  }\n": typeof types.PrintOrderFieldsFragmentDoc,
    "\n  query PrintOrders($filter: PrintOrderFilter, $first: Int!, $offset: Int!) {\n    printOrders(filter: $filter, first: $first, offset: $offset) {\n      items {\n        ...PrintOrderFields\n      }\n      total\n    }\n  }\n": typeof types.PrintOrdersDocument,
    "\n  query QuotePrintOrder($input: PrintOrderQuoteInput!) {\n    quotePrintOrder(input: $input) {\n      total\n      depositDue\n      lines {\n        kind\n        size\n        quantity\n        unitPrice\n        lineTotal\n      }\n    }\n  }\n": typeof types.QuotePrintOrderDocument,
    "\n  mutation CreatePrintOrder($input: CreatePrintOrderInput!) {\n    createPrintOrder(input: $input) {\n      ...PrintOrderFields\n    }\n  }\n": typeof types.CreatePrintOrderDocument,
    "\n  mutation AddPrintOrderPayment($id: ID!, $input: AddPrintOrderPaymentInput!) {\n    addPrintOrderPayment(id: $id, input: $input) {\n      ...PrintOrderFields\n    }\n  }\n": typeof types.AddPrintOrderPaymentDocument,
    "\n  mutation CancelPrintOrder($id: ID!, $input: CancelPrintOrderInput!) {\n    cancelPrintOrder(id: $id, input: $input) {\n      ...PrintOrderFields\n    }\n  }\n": typeof types.CancelPrintOrderDocument,
    "\n  mutation CollectPrintOrder($id: ID!, $input: CollectPrintOrderInput) {\n    collectPrintOrder(id: $id, input: $input) {\n      ...PrintOrderFields\n    }\n  }\n": typeof types.CollectPrintOrderDocument,
    "\n  query PrintOrderSummary {\n    printOrderSummary {\n      openCount\n      readyCount\n      lateCount\n      owingCount\n      owingTotal\n    }\n  }\n": typeof types.PrintOrderSummaryDocument,
    "\n  fragment PrintJobFields on PrintJob {\n    id\n    number\n    customerName\n    productName\n    colour\n    sizes {\n      size\n      quantity\n    }\n    shirtCount\n    placements {\n      position\n      printSize\n    }\n    sheets\n    designUrl\n    notes\n    dueDate\n    rush\n    stage\n    overdue\n    history {\n      stage\n      note\n      actorName\n      at\n    }\n    misprints {\n      size\n      quantity\n      reason\n      wasteCost\n      actorName\n      at\n    }\n  }\n": typeof types.PrintJobFieldsFragmentDoc,
    "\n  query PrintJobs($filter: PrintJobFilter) {\n    printJobs(filter: $filter) {\n      ...PrintJobFields\n    }\n  }\n": typeof types.PrintJobsDocument,
    "\n  mutation MovePrintJob($id: ID!, $input: MovePrintJobInput!) {\n    movePrintJob(id: $id, input: $input) {\n      ...PrintJobFields\n    }\n  }\n": typeof types.MovePrintJobDocument,
    "\n  mutation LogSpoilage($id: ID!, $input: LogSpoilageInput!) {\n    logSpoilage(id: $id, input: $input) {\n      ...PrintJobFields\n    }\n  }\n": typeof types.LogSpoilageDocument,
    "\n  query Report($input: ReportInput!) {\n    report(input: $input) {\n      from\n      to\n      money {\n        salesCount\n        tillSales\n        tillRefunds\n        printPayments\n        printRefunds\n        total\n      }\n      days {\n        date\n        salesCount\n        tillNet\n        printNet\n        total\n      }\n      byMethod {\n        method\n        amount\n      }\n      margin {\n        revenue\n        cost\n        profit\n      }\n      shirtsSold\n      printOrdersTaken\n      unpaid {\n        count\n        total\n        orders {\n          id\n          number\n          balance\n          dueDate\n          customer {\n            id\n            name\n          }\n        }\n      }\n      stock {\n        onHand\n        reserved\n        available\n        lowCount\n        outCount\n        costValue\n        priceValue\n      }\n      shifts {\n        id\n        userName\n        closedAt\n        expectedCash\n        countedCash\n        cashDifference\n      }\n      cashDifference\n    }\n  }\n": typeof types.ReportDocument,
    "\n  fragment SaleFields on Sale {\n    id\n    number\n    status\n    cashierName\n    createdAt\n    total\n    customer {\n      id\n      name\n      phone\n    }\n    lines {\n      sku\n      productName\n      colour\n      size\n      quantity\n      unitPrice\n      lineTotal\n    }\n    payments {\n      method\n      amount\n      reference\n    }\n    refund {\n      reason\n      actorName\n      refundedAt\n    }\n  }\n": typeof types.SaleFieldsFragmentDoc,
    "\n  query Sales($filter: SaleFilter, $first: Int!, $offset: Int!) {\n    sales(filter: $filter, first: $first, offset: $offset) {\n      items {\n        ...SaleFields\n      }\n      total\n    }\n  }\n": typeof types.SalesDocument,
    "\n  mutation CreateSale($input: CreateSaleInput!) {\n    createSale(input: $input) {\n      ...SaleFields\n    }\n  }\n": typeof types.CreateSaleDocument,
    "\n  mutation RefundSale($id: ID!, $input: RefundSaleInput!) {\n    refundSale(id: $id, input: $input) {\n      ...SaleFields\n    }\n  }\n": typeof types.RefundSaleDocument,
    "\n  query SalesSummary($filter: SaleFilter) {\n    salesSummary(filter: $filter) {\n      completedCount\n      completedTotal\n      shirtsSold\n      refundedCount\n      refundedTotal\n    }\n  }\n": typeof types.SalesSummaryDocument,
    "\n  fragment ShiftFields on Shift {\n    id\n    userName\n    status\n    openedAt\n    closedAt\n    closedByName\n    openingFloat\n    salesCount\n    refundsCount\n    takings {\n      method\n      amount\n    }\n    expectedCash\n    countedCash\n    cashDifference\n    note\n  }\n": typeof types.ShiftFieldsFragmentDoc,
    "\n  query MyShift {\n    myShift {\n      ...ShiftFields\n    }\n  }\n": typeof types.MyShiftDocument,
    "\n  query Shifts($filter: ShiftFilter, $first: Int!, $offset: Int!) {\n    shifts(filter: $filter, first: $first, offset: $offset) {\n      items {\n        ...ShiftFields\n      }\n      total\n    }\n  }\n": typeof types.ShiftsDocument,
    "\n  mutation StartShift {\n    startShift {\n      ...ShiftFields\n    }\n  }\n": typeof types.StartShiftDocument,
    "\n  mutation CloseShift($id: ID!, $input: CloseShiftInput!) {\n    closeShift(id: $id, input: $input) {\n      ...ShiftFields\n    }\n  }\n": typeof types.CloseShiftDocument,
    "\n  fragment StaffFields on User {\n    id\n    name\n    phone\n    role\n    active\n    salesThisMonth {\n      count\n      total\n    }\n  }\n": typeof types.StaffFieldsFragmentDoc,
    "\n  query Staff {\n    users {\n      ...StaffFields\n    }\n  }\n": typeof types.StaffDocument,
    "\n  fragment InviteFields on Invite {\n    id\n    kind\n    name\n    role\n    expiresAt\n  }\n": typeof types.InviteFieldsFragmentDoc,
    "\n  query Invites {\n    invites {\n      ...InviteFields\n    }\n  }\n": typeof types.InvitesDocument,
    "\n  mutation InviteStaff($input: InviteStaffInput!) {\n    inviteStaff(input: $input) {\n      token\n      invite {\n        ...InviteFields\n      }\n    }\n  }\n": typeof types.InviteStaffDocument,
    "\n  mutation PinResetLink($userId: ID!) {\n    pinResetLink(userId: $userId) {\n      token\n      invite {\n        ...InviteFields\n      }\n    }\n  }\n": typeof types.PinResetLinkDocument,
    "\n  mutation CancelInvite($id: ID!) {\n    cancelInvite(id: $id) {\n      id\n    }\n  }\n": typeof types.CancelInviteDocument,
    "\n  query JoinInvite($token: String!) {\n    invite(token: $token) {\n      kind\n      name\n      role\n    }\n  }\n": typeof types.JoinInviteDocument,
    "\n  mutation AcceptInvite($input: AcceptInviteInput!) {\n    acceptInvite(input: $input) {\n      expiresAt\n      user {\n        id\n      }\n    }\n  }\n": typeof types.AcceptInviteDocument,
    "\n  mutation CreateStaff($input: CreateUserInput!) {\n    createUser(input: $input) {\n      ...StaffFields\n    }\n  }\n": typeof types.CreateStaffDocument,
    "\n  mutation UpdateStaff($id: ID!, $input: UpdateUserInput!) {\n    updateUser(id: $id, input: $input) {\n      ...StaffFields\n    }\n  }\n": typeof types.UpdateStaffDocument,
    "\n  mutation DeactivateStaff($id: ID!) {\n    deactivateUser(id: $id) {\n      id\n      active\n    }\n  }\n": typeof types.DeactivateStaffDocument,
    "\n  fragment VariantFields on Variant {\n    id\n    colour\n    size\n    sku\n    onHand\n    reserved\n    available\n    low\n    product {\n      id\n      name\n      code\n      price\n    }\n  }\n": typeof types.VariantFieldsFragmentDoc,
    "\n  query Stock($productId: ID, $search: String) {\n    stock(productId: $productId, search: $search) {\n      ...VariantFields\n    }\n  }\n": typeof types.StockDocument,
    "\n  query LowStock {\n    lowStock {\n      ...VariantFields\n    }\n  }\n": typeof types.LowStockDocument,
    "\n  query StockMovements($filter: StockMovementFilter, $first: Int, $offset: Int!) {\n    stockMovements(filter: $filter, first: $first, offset: $offset) {\n      items {\n        id\n        reason\n        quantity\n        onHandAfter\n        reservedAfter\n        note\n        actorName\n        createdAt\n        variant {\n          ...VariantFields\n        }\n      }\n      total\n    }\n  }\n": typeof types.StockMovementsDocument,
    "\n  mutation ReceiveDelivery($input: ReceiveDeliveryInput!) {\n    receiveDelivery(input: $input) {\n      ...VariantFields\n    }\n  }\n": typeof types.ReceiveDeliveryDocument,
    "\n  mutation AdjustStock($input: AdjustStockInput!) {\n    adjustStock(input: $input) {\n      ...VariantFields\n    }\n  }\n": typeof types.AdjustStockDocument,
    "\n  mutation ReceiveDeliveries($input: ReceiveDeliveriesInput!) {\n    receiveDeliveries(input: $input) {\n      ...VariantFields\n    }\n  }\n": typeof types.ReceiveDeliveriesDocument,
};
const documents: Documents = {
    "\n  query AuditLog($filter: AuditLogFilter, $first: Int, $offset: Int!) {\n    auditLog(filter: $filter, first: $first, offset: $offset) {\n      items {\n        id\n        actorName\n        action\n        entityType\n        entityId\n        changes {\n          field\n          from\n          to\n        }\n        reason\n        createdAt\n      }\n      total\n    }\n  }\n": types.AuditLogDocument,
    "\n  query AuditNames {\n    users {\n      id\n      name\n    }\n    products(includeInactive: true) {\n      id\n      name\n      code\n    }\n  }\n": types.AuditNamesDocument,
    "\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      expiresAt\n      user {\n        id\n      }\n    }\n  }\n": types.LoginDocument,
    "\n  query LoginNames {\n    loginNames {\n      id\n      name\n    }\n  }\n": types.LoginNamesDocument,
    "\n  query Me {\n    me {\n      id\n      name\n      phone\n      role\n      mustChangePin\n      hasRecoveryCode\n    }\n  }\n": types.MeDocument,
    "\n  mutation SignUpOwner($input: SignUpOwnerInput!) {\n    signUpOwner(input: $input) {\n      expiresAt\n      recoveryCode\n      user {\n        id\n      }\n    }\n  }\n": types.SignUpOwnerDocument,
    "\n  mutation ChangeMyPin($input: ChangeMyPinInput!) {\n    changeMyPin(input: $input) {\n      expiresAt\n      user {\n        id\n        mustChangePin\n      }\n    }\n  }\n": types.ChangeMyPinDocument,
    "\n  query SetupStatus {\n    setupStatus {\n      needsSetup\n    }\n  }\n": types.SetupStatusDocument,
    "\n  mutation RecoverOwnerPin($input: RecoverOwnerPinInput!) {\n    recoverOwnerPin(input: $input) {\n      expiresAt\n      recoveryCode\n      user {\n        id\n      }\n    }\n  }\n": types.RecoverOwnerPinDocument,
    "\n  mutation NewRecoveryCode($pin: String!) {\n    newRecoveryCode(pin: $pin)\n  }\n": types.NewRecoveryCodeDocument,
    "\n  fragment ProductFields on Product {\n    id\n    name\n    type\n    category {\n      id\n      name\n      active\n    }\n    colours {\n      name\n      key\n      hex\n    }\n    code\n    price\n    cost\n    lowStockLevel\n    active\n  }\n": types.ProductFieldsFragmentDoc,
    "\n  query Products($search: String, $type: ProductType, $includeInactive: Boolean) {\n    products(search: $search, type: $type, includeInactive: $includeInactive) {\n      ...ProductFields\n    }\n  }\n": types.ProductsDocument,
    "\n  query Categories($includeInactive: Boolean) {\n    categories(includeInactive: $includeInactive) {\n      id\n      name\n      active\n    }\n  }\n": types.CategoriesDocument,
    "\n  mutation CreateCategory($input: CreateCategoryInput!) {\n    createCategory(input: $input) {\n      id\n      name\n      active\n    }\n  }\n": types.CreateCategoryDocument,
    "\n  mutation UpdateCategory($id: ID!, $input: UpdateCategoryInput!) {\n    updateCategory(id: $id, input: $input) {\n      id\n      name\n      active\n    }\n  }\n": types.UpdateCategoryDocument,
    "\n  mutation CreateProduct($input: CreateProductInput!) {\n    createProduct(input: $input) {\n      ...ProductFields\n    }\n  }\n": types.CreateProductDocument,
    "\n  mutation UpdateProduct($id: ID!, $input: UpdateProductInput!) {\n    updateProduct(id: $id, input: $input) {\n      ...ProductFields\n    }\n  }\n": types.UpdateProductDocument,
    "\n  query Pricing {\n    pricingSettings {\n      designFee\n      rushFee\n    }\n  }\n": types.PricingDocument,
    "\n  mutation UpdateFees($input: UpdatePricingSettingsInput!) {\n    updatePricingSettings(input: $input) {\n      designFee\n      rushFee\n    }\n  }\n": types.UpdateFeesDocument,
    "\n  mutation ImportProducts($input: ImportProductsInput!) {\n    importProducts(input: $input) {\n      created {\n        ...ProductFields\n      }\n      skipped\n    }\n  }\n": types.ImportProductsDocument,
    "\n  fragment CustomerFields on Customer {\n    id\n    name\n    phone\n    note\n  }\n": types.CustomerFieldsFragmentDoc,
    "\n  query Customers($search: String, $first: Int!, $offset: Int!) {\n    customers(search: $search, first: $first, offset: $offset) {\n      items {\n        ...CustomerFields\n      }\n      total\n    }\n  }\n": types.CustomersDocument,
    "\n  mutation CreateCustomer($input: CreateCustomerInput!) {\n    createCustomer(input: $input) {\n      ...CustomerFields\n    }\n  }\n": types.CreateCustomerDocument,
    "\n  mutation UpdateCustomer($id: ID!, $input: UpdateCustomerInput!) {\n    updateCustomer(id: $id, input: $input) {\n      ...CustomerFields\n    }\n  }\n": types.UpdateCustomerDocument,
    "\n  query CustomerSummary {\n    customerSummary {\n      total\n      newThisMonth\n      owingCount\n      owingTotal\n    }\n  }\n": types.CustomerSummaryDocument,
    "\n  query DashboardToday($input: ReportInput!) {\n    report(input: $input) {\n      from\n      to\n      shirtsSold\n      biggestSale\n      topSellers {\n        productName\n        quantity\n      }\n      byHour {\n        hour\n        salesCount\n      }\n    }\n  }\n": types.DashboardTodayDocument,
    "\n  query UploadsEnabled {\n    uploadsEnabled\n  }\n": types.UploadsEnabledDocument,
    "\n  mutation SignUpload {\n    signUpload {\n      uploadUrl\n      apiKey\n      timestamp\n      folder\n      allowedFormats\n      signature\n      maxBytes\n    }\n  }\n": types.SignUploadDocument,
    "\n  fragment PrintOrderFields on PrintOrder {\n    id\n    number\n    status\n    stage\n    overdue\n    readyAt\n    uncollected\n    collected {\n      actorName\n      at\n    }\n    customer {\n      id\n      name\n      phone\n      balanceOwed\n    }\n    productName\n    colour\n    placements {\n      position\n      printSize\n    }\n    designUrl\n    notes\n    dueDate\n    rush\n    depositPercent\n    depositDue\n    lines {\n      kind\n      size\n      sku\n      quantity\n      unitPrice\n      lineTotal\n    }\n    shirtCount\n    total\n    paid\n    balance\n    payments {\n      method\n      amount\n      reference\n      cashierName\n      paidAt\n    }\n    cancellation {\n      reason\n      actorName\n      refunds {\n        method\n        amount\n      }\n      cancelledAt\n    }\n    createdByName\n    createdAt\n  }\n": types.PrintOrderFieldsFragmentDoc,
    "\n  query PrintOrders($filter: PrintOrderFilter, $first: Int!, $offset: Int!) {\n    printOrders(filter: $filter, first: $first, offset: $offset) {\n      items {\n        ...PrintOrderFields\n      }\n      total\n    }\n  }\n": types.PrintOrdersDocument,
    "\n  query QuotePrintOrder($input: PrintOrderQuoteInput!) {\n    quotePrintOrder(input: $input) {\n      total\n      depositDue\n      lines {\n        kind\n        size\n        quantity\n        unitPrice\n        lineTotal\n      }\n    }\n  }\n": types.QuotePrintOrderDocument,
    "\n  mutation CreatePrintOrder($input: CreatePrintOrderInput!) {\n    createPrintOrder(input: $input) {\n      ...PrintOrderFields\n    }\n  }\n": types.CreatePrintOrderDocument,
    "\n  mutation AddPrintOrderPayment($id: ID!, $input: AddPrintOrderPaymentInput!) {\n    addPrintOrderPayment(id: $id, input: $input) {\n      ...PrintOrderFields\n    }\n  }\n": types.AddPrintOrderPaymentDocument,
    "\n  mutation CancelPrintOrder($id: ID!, $input: CancelPrintOrderInput!) {\n    cancelPrintOrder(id: $id, input: $input) {\n      ...PrintOrderFields\n    }\n  }\n": types.CancelPrintOrderDocument,
    "\n  mutation CollectPrintOrder($id: ID!, $input: CollectPrintOrderInput) {\n    collectPrintOrder(id: $id, input: $input) {\n      ...PrintOrderFields\n    }\n  }\n": types.CollectPrintOrderDocument,
    "\n  query PrintOrderSummary {\n    printOrderSummary {\n      openCount\n      readyCount\n      lateCount\n      owingCount\n      owingTotal\n    }\n  }\n": types.PrintOrderSummaryDocument,
    "\n  fragment PrintJobFields on PrintJob {\n    id\n    number\n    customerName\n    productName\n    colour\n    sizes {\n      size\n      quantity\n    }\n    shirtCount\n    placements {\n      position\n      printSize\n    }\n    sheets\n    designUrl\n    notes\n    dueDate\n    rush\n    stage\n    overdue\n    history {\n      stage\n      note\n      actorName\n      at\n    }\n    misprints {\n      size\n      quantity\n      reason\n      wasteCost\n      actorName\n      at\n    }\n  }\n": types.PrintJobFieldsFragmentDoc,
    "\n  query PrintJobs($filter: PrintJobFilter) {\n    printJobs(filter: $filter) {\n      ...PrintJobFields\n    }\n  }\n": types.PrintJobsDocument,
    "\n  mutation MovePrintJob($id: ID!, $input: MovePrintJobInput!) {\n    movePrintJob(id: $id, input: $input) {\n      ...PrintJobFields\n    }\n  }\n": types.MovePrintJobDocument,
    "\n  mutation LogSpoilage($id: ID!, $input: LogSpoilageInput!) {\n    logSpoilage(id: $id, input: $input) {\n      ...PrintJobFields\n    }\n  }\n": types.LogSpoilageDocument,
    "\n  query Report($input: ReportInput!) {\n    report(input: $input) {\n      from\n      to\n      money {\n        salesCount\n        tillSales\n        tillRefunds\n        printPayments\n        printRefunds\n        total\n      }\n      days {\n        date\n        salesCount\n        tillNet\n        printNet\n        total\n      }\n      byMethod {\n        method\n        amount\n      }\n      margin {\n        revenue\n        cost\n        profit\n      }\n      shirtsSold\n      printOrdersTaken\n      unpaid {\n        count\n        total\n        orders {\n          id\n          number\n          balance\n          dueDate\n          customer {\n            id\n            name\n          }\n        }\n      }\n      stock {\n        onHand\n        reserved\n        available\n        lowCount\n        outCount\n        costValue\n        priceValue\n      }\n      shifts {\n        id\n        userName\n        closedAt\n        expectedCash\n        countedCash\n        cashDifference\n      }\n      cashDifference\n    }\n  }\n": types.ReportDocument,
    "\n  fragment SaleFields on Sale {\n    id\n    number\n    status\n    cashierName\n    createdAt\n    total\n    customer {\n      id\n      name\n      phone\n    }\n    lines {\n      sku\n      productName\n      colour\n      size\n      quantity\n      unitPrice\n      lineTotal\n    }\n    payments {\n      method\n      amount\n      reference\n    }\n    refund {\n      reason\n      actorName\n      refundedAt\n    }\n  }\n": types.SaleFieldsFragmentDoc,
    "\n  query Sales($filter: SaleFilter, $first: Int!, $offset: Int!) {\n    sales(filter: $filter, first: $first, offset: $offset) {\n      items {\n        ...SaleFields\n      }\n      total\n    }\n  }\n": types.SalesDocument,
    "\n  mutation CreateSale($input: CreateSaleInput!) {\n    createSale(input: $input) {\n      ...SaleFields\n    }\n  }\n": types.CreateSaleDocument,
    "\n  mutation RefundSale($id: ID!, $input: RefundSaleInput!) {\n    refundSale(id: $id, input: $input) {\n      ...SaleFields\n    }\n  }\n": types.RefundSaleDocument,
    "\n  query SalesSummary($filter: SaleFilter) {\n    salesSummary(filter: $filter) {\n      completedCount\n      completedTotal\n      shirtsSold\n      refundedCount\n      refundedTotal\n    }\n  }\n": types.SalesSummaryDocument,
    "\n  fragment ShiftFields on Shift {\n    id\n    userName\n    status\n    openedAt\n    closedAt\n    closedByName\n    openingFloat\n    salesCount\n    refundsCount\n    takings {\n      method\n      amount\n    }\n    expectedCash\n    countedCash\n    cashDifference\n    note\n  }\n": types.ShiftFieldsFragmentDoc,
    "\n  query MyShift {\n    myShift {\n      ...ShiftFields\n    }\n  }\n": types.MyShiftDocument,
    "\n  query Shifts($filter: ShiftFilter, $first: Int!, $offset: Int!) {\n    shifts(filter: $filter, first: $first, offset: $offset) {\n      items {\n        ...ShiftFields\n      }\n      total\n    }\n  }\n": types.ShiftsDocument,
    "\n  mutation StartShift {\n    startShift {\n      ...ShiftFields\n    }\n  }\n": types.StartShiftDocument,
    "\n  mutation CloseShift($id: ID!, $input: CloseShiftInput!) {\n    closeShift(id: $id, input: $input) {\n      ...ShiftFields\n    }\n  }\n": types.CloseShiftDocument,
    "\n  fragment StaffFields on User {\n    id\n    name\n    phone\n    role\n    active\n    salesThisMonth {\n      count\n      total\n    }\n  }\n": types.StaffFieldsFragmentDoc,
    "\n  query Staff {\n    users {\n      ...StaffFields\n    }\n  }\n": types.StaffDocument,
    "\n  fragment InviteFields on Invite {\n    id\n    kind\n    name\n    role\n    expiresAt\n  }\n": types.InviteFieldsFragmentDoc,
    "\n  query Invites {\n    invites {\n      ...InviteFields\n    }\n  }\n": types.InvitesDocument,
    "\n  mutation InviteStaff($input: InviteStaffInput!) {\n    inviteStaff(input: $input) {\n      token\n      invite {\n        ...InviteFields\n      }\n    }\n  }\n": types.InviteStaffDocument,
    "\n  mutation PinResetLink($userId: ID!) {\n    pinResetLink(userId: $userId) {\n      token\n      invite {\n        ...InviteFields\n      }\n    }\n  }\n": types.PinResetLinkDocument,
    "\n  mutation CancelInvite($id: ID!) {\n    cancelInvite(id: $id) {\n      id\n    }\n  }\n": types.CancelInviteDocument,
    "\n  query JoinInvite($token: String!) {\n    invite(token: $token) {\n      kind\n      name\n      role\n    }\n  }\n": types.JoinInviteDocument,
    "\n  mutation AcceptInvite($input: AcceptInviteInput!) {\n    acceptInvite(input: $input) {\n      expiresAt\n      user {\n        id\n      }\n    }\n  }\n": types.AcceptInviteDocument,
    "\n  mutation CreateStaff($input: CreateUserInput!) {\n    createUser(input: $input) {\n      ...StaffFields\n    }\n  }\n": types.CreateStaffDocument,
    "\n  mutation UpdateStaff($id: ID!, $input: UpdateUserInput!) {\n    updateUser(id: $id, input: $input) {\n      ...StaffFields\n    }\n  }\n": types.UpdateStaffDocument,
    "\n  mutation DeactivateStaff($id: ID!) {\n    deactivateUser(id: $id) {\n      id\n      active\n    }\n  }\n": types.DeactivateStaffDocument,
    "\n  fragment VariantFields on Variant {\n    id\n    colour\n    size\n    sku\n    onHand\n    reserved\n    available\n    low\n    product {\n      id\n      name\n      code\n      price\n    }\n  }\n": types.VariantFieldsFragmentDoc,
    "\n  query Stock($productId: ID, $search: String) {\n    stock(productId: $productId, search: $search) {\n      ...VariantFields\n    }\n  }\n": types.StockDocument,
    "\n  query LowStock {\n    lowStock {\n      ...VariantFields\n    }\n  }\n": types.LowStockDocument,
    "\n  query StockMovements($filter: StockMovementFilter, $first: Int, $offset: Int!) {\n    stockMovements(filter: $filter, first: $first, offset: $offset) {\n      items {\n        id\n        reason\n        quantity\n        onHandAfter\n        reservedAfter\n        note\n        actorName\n        createdAt\n        variant {\n          ...VariantFields\n        }\n      }\n      total\n    }\n  }\n": types.StockMovementsDocument,
    "\n  mutation ReceiveDelivery($input: ReceiveDeliveryInput!) {\n    receiveDelivery(input: $input) {\n      ...VariantFields\n    }\n  }\n": types.ReceiveDeliveryDocument,
    "\n  mutation AdjustStock($input: AdjustStockInput!) {\n    adjustStock(input: $input) {\n      ...VariantFields\n    }\n  }\n": types.AdjustStockDocument,
    "\n  mutation ReceiveDeliveries($input: ReceiveDeliveriesInput!) {\n    receiveDeliveries(input: $input) {\n      ...VariantFields\n    }\n  }\n": types.ReceiveDeliveriesDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query AuditLog($filter: AuditLogFilter, $first: Int, $offset: Int!) {\n    auditLog(filter: $filter, first: $first, offset: $offset) {\n      items {\n        id\n        actorName\n        action\n        entityType\n        entityId\n        changes {\n          field\n          from\n          to\n        }\n        reason\n        createdAt\n      }\n      total\n    }\n  }\n"): (typeof documents)["\n  query AuditLog($filter: AuditLogFilter, $first: Int, $offset: Int!) {\n    auditLog(filter: $filter, first: $first, offset: $offset) {\n      items {\n        id\n        actorName\n        action\n        entityType\n        entityId\n        changes {\n          field\n          from\n          to\n        }\n        reason\n        createdAt\n      }\n      total\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query AuditNames {\n    users {\n      id\n      name\n    }\n    products(includeInactive: true) {\n      id\n      name\n      code\n    }\n  }\n"): (typeof documents)["\n  query AuditNames {\n    users {\n      id\n      name\n    }\n    products(includeInactive: true) {\n      id\n      name\n      code\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      expiresAt\n      user {\n        id\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      expiresAt\n      user {\n        id\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query LoginNames {\n    loginNames {\n      id\n      name\n    }\n  }\n"): (typeof documents)["\n  query LoginNames {\n    loginNames {\n      id\n      name\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Me {\n    me {\n      id\n      name\n      phone\n      role\n      mustChangePin\n      hasRecoveryCode\n    }\n  }\n"): (typeof documents)["\n  query Me {\n    me {\n      id\n      name\n      phone\n      role\n      mustChangePin\n      hasRecoveryCode\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SignUpOwner($input: SignUpOwnerInput!) {\n    signUpOwner(input: $input) {\n      expiresAt\n      recoveryCode\n      user {\n        id\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation SignUpOwner($input: SignUpOwnerInput!) {\n    signUpOwner(input: $input) {\n      expiresAt\n      recoveryCode\n      user {\n        id\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ChangeMyPin($input: ChangeMyPinInput!) {\n    changeMyPin(input: $input) {\n      expiresAt\n      user {\n        id\n        mustChangePin\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation ChangeMyPin($input: ChangeMyPinInput!) {\n    changeMyPin(input: $input) {\n      expiresAt\n      user {\n        id\n        mustChangePin\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query SetupStatus {\n    setupStatus {\n      needsSetup\n    }\n  }\n"): (typeof documents)["\n  query SetupStatus {\n    setupStatus {\n      needsSetup\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation RecoverOwnerPin($input: RecoverOwnerPinInput!) {\n    recoverOwnerPin(input: $input) {\n      expiresAt\n      recoveryCode\n      user {\n        id\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation RecoverOwnerPin($input: RecoverOwnerPinInput!) {\n    recoverOwnerPin(input: $input) {\n      expiresAt\n      recoveryCode\n      user {\n        id\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation NewRecoveryCode($pin: String!) {\n    newRecoveryCode(pin: $pin)\n  }\n"): (typeof documents)["\n  mutation NewRecoveryCode($pin: String!) {\n    newRecoveryCode(pin: $pin)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment ProductFields on Product {\n    id\n    name\n    type\n    category {\n      id\n      name\n      active\n    }\n    colours {\n      name\n      key\n      hex\n    }\n    code\n    price\n    cost\n    lowStockLevel\n    active\n  }\n"): (typeof documents)["\n  fragment ProductFields on Product {\n    id\n    name\n    type\n    category {\n      id\n      name\n      active\n    }\n    colours {\n      name\n      key\n      hex\n    }\n    code\n    price\n    cost\n    lowStockLevel\n    active\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Products($search: String, $type: ProductType, $includeInactive: Boolean) {\n    products(search: $search, type: $type, includeInactive: $includeInactive) {\n      ...ProductFields\n    }\n  }\n"): (typeof documents)["\n  query Products($search: String, $type: ProductType, $includeInactive: Boolean) {\n    products(search: $search, type: $type, includeInactive: $includeInactive) {\n      ...ProductFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Categories($includeInactive: Boolean) {\n    categories(includeInactive: $includeInactive) {\n      id\n      name\n      active\n    }\n  }\n"): (typeof documents)["\n  query Categories($includeInactive: Boolean) {\n    categories(includeInactive: $includeInactive) {\n      id\n      name\n      active\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateCategory($input: CreateCategoryInput!) {\n    createCategory(input: $input) {\n      id\n      name\n      active\n    }\n  }\n"): (typeof documents)["\n  mutation CreateCategory($input: CreateCategoryInput!) {\n    createCategory(input: $input) {\n      id\n      name\n      active\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateCategory($id: ID!, $input: UpdateCategoryInput!) {\n    updateCategory(id: $id, input: $input) {\n      id\n      name\n      active\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateCategory($id: ID!, $input: UpdateCategoryInput!) {\n    updateCategory(id: $id, input: $input) {\n      id\n      name\n      active\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateProduct($input: CreateProductInput!) {\n    createProduct(input: $input) {\n      ...ProductFields\n    }\n  }\n"): (typeof documents)["\n  mutation CreateProduct($input: CreateProductInput!) {\n    createProduct(input: $input) {\n      ...ProductFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateProduct($id: ID!, $input: UpdateProductInput!) {\n    updateProduct(id: $id, input: $input) {\n      ...ProductFields\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateProduct($id: ID!, $input: UpdateProductInput!) {\n    updateProduct(id: $id, input: $input) {\n      ...ProductFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Pricing {\n    pricingSettings {\n      designFee\n      rushFee\n    }\n  }\n"): (typeof documents)["\n  query Pricing {\n    pricingSettings {\n      designFee\n      rushFee\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateFees($input: UpdatePricingSettingsInput!) {\n    updatePricingSettings(input: $input) {\n      designFee\n      rushFee\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateFees($input: UpdatePricingSettingsInput!) {\n    updatePricingSettings(input: $input) {\n      designFee\n      rushFee\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ImportProducts($input: ImportProductsInput!) {\n    importProducts(input: $input) {\n      created {\n        ...ProductFields\n      }\n      skipped\n    }\n  }\n"): (typeof documents)["\n  mutation ImportProducts($input: ImportProductsInput!) {\n    importProducts(input: $input) {\n      created {\n        ...ProductFields\n      }\n      skipped\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment CustomerFields on Customer {\n    id\n    name\n    phone\n    note\n  }\n"): (typeof documents)["\n  fragment CustomerFields on Customer {\n    id\n    name\n    phone\n    note\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Customers($search: String, $first: Int!, $offset: Int!) {\n    customers(search: $search, first: $first, offset: $offset) {\n      items {\n        ...CustomerFields\n      }\n      total\n    }\n  }\n"): (typeof documents)["\n  query Customers($search: String, $first: Int!, $offset: Int!) {\n    customers(search: $search, first: $first, offset: $offset) {\n      items {\n        ...CustomerFields\n      }\n      total\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateCustomer($input: CreateCustomerInput!) {\n    createCustomer(input: $input) {\n      ...CustomerFields\n    }\n  }\n"): (typeof documents)["\n  mutation CreateCustomer($input: CreateCustomerInput!) {\n    createCustomer(input: $input) {\n      ...CustomerFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateCustomer($id: ID!, $input: UpdateCustomerInput!) {\n    updateCustomer(id: $id, input: $input) {\n      ...CustomerFields\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateCustomer($id: ID!, $input: UpdateCustomerInput!) {\n    updateCustomer(id: $id, input: $input) {\n      ...CustomerFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query CustomerSummary {\n    customerSummary {\n      total\n      newThisMonth\n      owingCount\n      owingTotal\n    }\n  }\n"): (typeof documents)["\n  query CustomerSummary {\n    customerSummary {\n      total\n      newThisMonth\n      owingCount\n      owingTotal\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DashboardToday($input: ReportInput!) {\n    report(input: $input) {\n      from\n      to\n      shirtsSold\n      biggestSale\n      topSellers {\n        productName\n        quantity\n      }\n      byHour {\n        hour\n        salesCount\n      }\n    }\n  }\n"): (typeof documents)["\n  query DashboardToday($input: ReportInput!) {\n    report(input: $input) {\n      from\n      to\n      shirtsSold\n      biggestSale\n      topSellers {\n        productName\n        quantity\n      }\n      byHour {\n        hour\n        salesCount\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query UploadsEnabled {\n    uploadsEnabled\n  }\n"): (typeof documents)["\n  query UploadsEnabled {\n    uploadsEnabled\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SignUpload {\n    signUpload {\n      uploadUrl\n      apiKey\n      timestamp\n      folder\n      allowedFormats\n      signature\n      maxBytes\n    }\n  }\n"): (typeof documents)["\n  mutation SignUpload {\n    signUpload {\n      uploadUrl\n      apiKey\n      timestamp\n      folder\n      allowedFormats\n      signature\n      maxBytes\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment PrintOrderFields on PrintOrder {\n    id\n    number\n    status\n    stage\n    overdue\n    readyAt\n    uncollected\n    collected {\n      actorName\n      at\n    }\n    customer {\n      id\n      name\n      phone\n      balanceOwed\n    }\n    productName\n    colour\n    placements {\n      position\n      printSize\n    }\n    designUrl\n    notes\n    dueDate\n    rush\n    depositPercent\n    depositDue\n    lines {\n      kind\n      size\n      sku\n      quantity\n      unitPrice\n      lineTotal\n    }\n    shirtCount\n    total\n    paid\n    balance\n    payments {\n      method\n      amount\n      reference\n      cashierName\n      paidAt\n    }\n    cancellation {\n      reason\n      actorName\n      refunds {\n        method\n        amount\n      }\n      cancelledAt\n    }\n    createdByName\n    createdAt\n  }\n"): (typeof documents)["\n  fragment PrintOrderFields on PrintOrder {\n    id\n    number\n    status\n    stage\n    overdue\n    readyAt\n    uncollected\n    collected {\n      actorName\n      at\n    }\n    customer {\n      id\n      name\n      phone\n      balanceOwed\n    }\n    productName\n    colour\n    placements {\n      position\n      printSize\n    }\n    designUrl\n    notes\n    dueDate\n    rush\n    depositPercent\n    depositDue\n    lines {\n      kind\n      size\n      sku\n      quantity\n      unitPrice\n      lineTotal\n    }\n    shirtCount\n    total\n    paid\n    balance\n    payments {\n      method\n      amount\n      reference\n      cashierName\n      paidAt\n    }\n    cancellation {\n      reason\n      actorName\n      refunds {\n        method\n        amount\n      }\n      cancelledAt\n    }\n    createdByName\n    createdAt\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query PrintOrders($filter: PrintOrderFilter, $first: Int!, $offset: Int!) {\n    printOrders(filter: $filter, first: $first, offset: $offset) {\n      items {\n        ...PrintOrderFields\n      }\n      total\n    }\n  }\n"): (typeof documents)["\n  query PrintOrders($filter: PrintOrderFilter, $first: Int!, $offset: Int!) {\n    printOrders(filter: $filter, first: $first, offset: $offset) {\n      items {\n        ...PrintOrderFields\n      }\n      total\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query QuotePrintOrder($input: PrintOrderQuoteInput!) {\n    quotePrintOrder(input: $input) {\n      total\n      depositDue\n      lines {\n        kind\n        size\n        quantity\n        unitPrice\n        lineTotal\n      }\n    }\n  }\n"): (typeof documents)["\n  query QuotePrintOrder($input: PrintOrderQuoteInput!) {\n    quotePrintOrder(input: $input) {\n      total\n      depositDue\n      lines {\n        kind\n        size\n        quantity\n        unitPrice\n        lineTotal\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreatePrintOrder($input: CreatePrintOrderInput!) {\n    createPrintOrder(input: $input) {\n      ...PrintOrderFields\n    }\n  }\n"): (typeof documents)["\n  mutation CreatePrintOrder($input: CreatePrintOrderInput!) {\n    createPrintOrder(input: $input) {\n      ...PrintOrderFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation AddPrintOrderPayment($id: ID!, $input: AddPrintOrderPaymentInput!) {\n    addPrintOrderPayment(id: $id, input: $input) {\n      ...PrintOrderFields\n    }\n  }\n"): (typeof documents)["\n  mutation AddPrintOrderPayment($id: ID!, $input: AddPrintOrderPaymentInput!) {\n    addPrintOrderPayment(id: $id, input: $input) {\n      ...PrintOrderFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CancelPrintOrder($id: ID!, $input: CancelPrintOrderInput!) {\n    cancelPrintOrder(id: $id, input: $input) {\n      ...PrintOrderFields\n    }\n  }\n"): (typeof documents)["\n  mutation CancelPrintOrder($id: ID!, $input: CancelPrintOrderInput!) {\n    cancelPrintOrder(id: $id, input: $input) {\n      ...PrintOrderFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CollectPrintOrder($id: ID!, $input: CollectPrintOrderInput) {\n    collectPrintOrder(id: $id, input: $input) {\n      ...PrintOrderFields\n    }\n  }\n"): (typeof documents)["\n  mutation CollectPrintOrder($id: ID!, $input: CollectPrintOrderInput) {\n    collectPrintOrder(id: $id, input: $input) {\n      ...PrintOrderFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query PrintOrderSummary {\n    printOrderSummary {\n      openCount\n      readyCount\n      lateCount\n      owingCount\n      owingTotal\n    }\n  }\n"): (typeof documents)["\n  query PrintOrderSummary {\n    printOrderSummary {\n      openCount\n      readyCount\n      lateCount\n      owingCount\n      owingTotal\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment PrintJobFields on PrintJob {\n    id\n    number\n    customerName\n    productName\n    colour\n    sizes {\n      size\n      quantity\n    }\n    shirtCount\n    placements {\n      position\n      printSize\n    }\n    sheets\n    designUrl\n    notes\n    dueDate\n    rush\n    stage\n    overdue\n    history {\n      stage\n      note\n      actorName\n      at\n    }\n    misprints {\n      size\n      quantity\n      reason\n      wasteCost\n      actorName\n      at\n    }\n  }\n"): (typeof documents)["\n  fragment PrintJobFields on PrintJob {\n    id\n    number\n    customerName\n    productName\n    colour\n    sizes {\n      size\n      quantity\n    }\n    shirtCount\n    placements {\n      position\n      printSize\n    }\n    sheets\n    designUrl\n    notes\n    dueDate\n    rush\n    stage\n    overdue\n    history {\n      stage\n      note\n      actorName\n      at\n    }\n    misprints {\n      size\n      quantity\n      reason\n      wasteCost\n      actorName\n      at\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query PrintJobs($filter: PrintJobFilter) {\n    printJobs(filter: $filter) {\n      ...PrintJobFields\n    }\n  }\n"): (typeof documents)["\n  query PrintJobs($filter: PrintJobFilter) {\n    printJobs(filter: $filter) {\n      ...PrintJobFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation MovePrintJob($id: ID!, $input: MovePrintJobInput!) {\n    movePrintJob(id: $id, input: $input) {\n      ...PrintJobFields\n    }\n  }\n"): (typeof documents)["\n  mutation MovePrintJob($id: ID!, $input: MovePrintJobInput!) {\n    movePrintJob(id: $id, input: $input) {\n      ...PrintJobFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation LogSpoilage($id: ID!, $input: LogSpoilageInput!) {\n    logSpoilage(id: $id, input: $input) {\n      ...PrintJobFields\n    }\n  }\n"): (typeof documents)["\n  mutation LogSpoilage($id: ID!, $input: LogSpoilageInput!) {\n    logSpoilage(id: $id, input: $input) {\n      ...PrintJobFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Report($input: ReportInput!) {\n    report(input: $input) {\n      from\n      to\n      money {\n        salesCount\n        tillSales\n        tillRefunds\n        printPayments\n        printRefunds\n        total\n      }\n      days {\n        date\n        salesCount\n        tillNet\n        printNet\n        total\n      }\n      byMethod {\n        method\n        amount\n      }\n      margin {\n        revenue\n        cost\n        profit\n      }\n      shirtsSold\n      printOrdersTaken\n      unpaid {\n        count\n        total\n        orders {\n          id\n          number\n          balance\n          dueDate\n          customer {\n            id\n            name\n          }\n        }\n      }\n      stock {\n        onHand\n        reserved\n        available\n        lowCount\n        outCount\n        costValue\n        priceValue\n      }\n      shifts {\n        id\n        userName\n        closedAt\n        expectedCash\n        countedCash\n        cashDifference\n      }\n      cashDifference\n    }\n  }\n"): (typeof documents)["\n  query Report($input: ReportInput!) {\n    report(input: $input) {\n      from\n      to\n      money {\n        salesCount\n        tillSales\n        tillRefunds\n        printPayments\n        printRefunds\n        total\n      }\n      days {\n        date\n        salesCount\n        tillNet\n        printNet\n        total\n      }\n      byMethod {\n        method\n        amount\n      }\n      margin {\n        revenue\n        cost\n        profit\n      }\n      shirtsSold\n      printOrdersTaken\n      unpaid {\n        count\n        total\n        orders {\n          id\n          number\n          balance\n          dueDate\n          customer {\n            id\n            name\n          }\n        }\n      }\n      stock {\n        onHand\n        reserved\n        available\n        lowCount\n        outCount\n        costValue\n        priceValue\n      }\n      shifts {\n        id\n        userName\n        closedAt\n        expectedCash\n        countedCash\n        cashDifference\n      }\n      cashDifference\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment SaleFields on Sale {\n    id\n    number\n    status\n    cashierName\n    createdAt\n    total\n    customer {\n      id\n      name\n      phone\n    }\n    lines {\n      sku\n      productName\n      colour\n      size\n      quantity\n      unitPrice\n      lineTotal\n    }\n    payments {\n      method\n      amount\n      reference\n    }\n    refund {\n      reason\n      actorName\n      refundedAt\n    }\n  }\n"): (typeof documents)["\n  fragment SaleFields on Sale {\n    id\n    number\n    status\n    cashierName\n    createdAt\n    total\n    customer {\n      id\n      name\n      phone\n    }\n    lines {\n      sku\n      productName\n      colour\n      size\n      quantity\n      unitPrice\n      lineTotal\n    }\n    payments {\n      method\n      amount\n      reference\n    }\n    refund {\n      reason\n      actorName\n      refundedAt\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Sales($filter: SaleFilter, $first: Int!, $offset: Int!) {\n    sales(filter: $filter, first: $first, offset: $offset) {\n      items {\n        ...SaleFields\n      }\n      total\n    }\n  }\n"): (typeof documents)["\n  query Sales($filter: SaleFilter, $first: Int!, $offset: Int!) {\n    sales(filter: $filter, first: $first, offset: $offset) {\n      items {\n        ...SaleFields\n      }\n      total\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateSale($input: CreateSaleInput!) {\n    createSale(input: $input) {\n      ...SaleFields\n    }\n  }\n"): (typeof documents)["\n  mutation CreateSale($input: CreateSaleInput!) {\n    createSale(input: $input) {\n      ...SaleFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation RefundSale($id: ID!, $input: RefundSaleInput!) {\n    refundSale(id: $id, input: $input) {\n      ...SaleFields\n    }\n  }\n"): (typeof documents)["\n  mutation RefundSale($id: ID!, $input: RefundSaleInput!) {\n    refundSale(id: $id, input: $input) {\n      ...SaleFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query SalesSummary($filter: SaleFilter) {\n    salesSummary(filter: $filter) {\n      completedCount\n      completedTotal\n      shirtsSold\n      refundedCount\n      refundedTotal\n    }\n  }\n"): (typeof documents)["\n  query SalesSummary($filter: SaleFilter) {\n    salesSummary(filter: $filter) {\n      completedCount\n      completedTotal\n      shirtsSold\n      refundedCount\n      refundedTotal\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment ShiftFields on Shift {\n    id\n    userName\n    status\n    openedAt\n    closedAt\n    closedByName\n    openingFloat\n    salesCount\n    refundsCount\n    takings {\n      method\n      amount\n    }\n    expectedCash\n    countedCash\n    cashDifference\n    note\n  }\n"): (typeof documents)["\n  fragment ShiftFields on Shift {\n    id\n    userName\n    status\n    openedAt\n    closedAt\n    closedByName\n    openingFloat\n    salesCount\n    refundsCount\n    takings {\n      method\n      amount\n    }\n    expectedCash\n    countedCash\n    cashDifference\n    note\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query MyShift {\n    myShift {\n      ...ShiftFields\n    }\n  }\n"): (typeof documents)["\n  query MyShift {\n    myShift {\n      ...ShiftFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Shifts($filter: ShiftFilter, $first: Int!, $offset: Int!) {\n    shifts(filter: $filter, first: $first, offset: $offset) {\n      items {\n        ...ShiftFields\n      }\n      total\n    }\n  }\n"): (typeof documents)["\n  query Shifts($filter: ShiftFilter, $first: Int!, $offset: Int!) {\n    shifts(filter: $filter, first: $first, offset: $offset) {\n      items {\n        ...ShiftFields\n      }\n      total\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation StartShift {\n    startShift {\n      ...ShiftFields\n    }\n  }\n"): (typeof documents)["\n  mutation StartShift {\n    startShift {\n      ...ShiftFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CloseShift($id: ID!, $input: CloseShiftInput!) {\n    closeShift(id: $id, input: $input) {\n      ...ShiftFields\n    }\n  }\n"): (typeof documents)["\n  mutation CloseShift($id: ID!, $input: CloseShiftInput!) {\n    closeShift(id: $id, input: $input) {\n      ...ShiftFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment StaffFields on User {\n    id\n    name\n    phone\n    role\n    active\n    salesThisMonth {\n      count\n      total\n    }\n  }\n"): (typeof documents)["\n  fragment StaffFields on User {\n    id\n    name\n    phone\n    role\n    active\n    salesThisMonth {\n      count\n      total\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Staff {\n    users {\n      ...StaffFields\n    }\n  }\n"): (typeof documents)["\n  query Staff {\n    users {\n      ...StaffFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment InviteFields on Invite {\n    id\n    kind\n    name\n    role\n    expiresAt\n  }\n"): (typeof documents)["\n  fragment InviteFields on Invite {\n    id\n    kind\n    name\n    role\n    expiresAt\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Invites {\n    invites {\n      ...InviteFields\n    }\n  }\n"): (typeof documents)["\n  query Invites {\n    invites {\n      ...InviteFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation InviteStaff($input: InviteStaffInput!) {\n    inviteStaff(input: $input) {\n      token\n      invite {\n        ...InviteFields\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation InviteStaff($input: InviteStaffInput!) {\n    inviteStaff(input: $input) {\n      token\n      invite {\n        ...InviteFields\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation PinResetLink($userId: ID!) {\n    pinResetLink(userId: $userId) {\n      token\n      invite {\n        ...InviteFields\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation PinResetLink($userId: ID!) {\n    pinResetLink(userId: $userId) {\n      token\n      invite {\n        ...InviteFields\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CancelInvite($id: ID!) {\n    cancelInvite(id: $id) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CancelInvite($id: ID!) {\n    cancelInvite(id: $id) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query JoinInvite($token: String!) {\n    invite(token: $token) {\n      kind\n      name\n      role\n    }\n  }\n"): (typeof documents)["\n  query JoinInvite($token: String!) {\n    invite(token: $token) {\n      kind\n      name\n      role\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation AcceptInvite($input: AcceptInviteInput!) {\n    acceptInvite(input: $input) {\n      expiresAt\n      user {\n        id\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation AcceptInvite($input: AcceptInviteInput!) {\n    acceptInvite(input: $input) {\n      expiresAt\n      user {\n        id\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateStaff($input: CreateUserInput!) {\n    createUser(input: $input) {\n      ...StaffFields\n    }\n  }\n"): (typeof documents)["\n  mutation CreateStaff($input: CreateUserInput!) {\n    createUser(input: $input) {\n      ...StaffFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateStaff($id: ID!, $input: UpdateUserInput!) {\n    updateUser(id: $id, input: $input) {\n      ...StaffFields\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateStaff($id: ID!, $input: UpdateUserInput!) {\n    updateUser(id: $id, input: $input) {\n      ...StaffFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeactivateStaff($id: ID!) {\n    deactivateUser(id: $id) {\n      id\n      active\n    }\n  }\n"): (typeof documents)["\n  mutation DeactivateStaff($id: ID!) {\n    deactivateUser(id: $id) {\n      id\n      active\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment VariantFields on Variant {\n    id\n    colour\n    size\n    sku\n    onHand\n    reserved\n    available\n    low\n    product {\n      id\n      name\n      code\n      price\n    }\n  }\n"): (typeof documents)["\n  fragment VariantFields on Variant {\n    id\n    colour\n    size\n    sku\n    onHand\n    reserved\n    available\n    low\n    product {\n      id\n      name\n      code\n      price\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Stock($productId: ID, $search: String) {\n    stock(productId: $productId, search: $search) {\n      ...VariantFields\n    }\n  }\n"): (typeof documents)["\n  query Stock($productId: ID, $search: String) {\n    stock(productId: $productId, search: $search) {\n      ...VariantFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query LowStock {\n    lowStock {\n      ...VariantFields\n    }\n  }\n"): (typeof documents)["\n  query LowStock {\n    lowStock {\n      ...VariantFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query StockMovements($filter: StockMovementFilter, $first: Int, $offset: Int!) {\n    stockMovements(filter: $filter, first: $first, offset: $offset) {\n      items {\n        id\n        reason\n        quantity\n        onHandAfter\n        reservedAfter\n        note\n        actorName\n        createdAt\n        variant {\n          ...VariantFields\n        }\n      }\n      total\n    }\n  }\n"): (typeof documents)["\n  query StockMovements($filter: StockMovementFilter, $first: Int, $offset: Int!) {\n    stockMovements(filter: $filter, first: $first, offset: $offset) {\n      items {\n        id\n        reason\n        quantity\n        onHandAfter\n        reservedAfter\n        note\n        actorName\n        createdAt\n        variant {\n          ...VariantFields\n        }\n      }\n      total\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ReceiveDelivery($input: ReceiveDeliveryInput!) {\n    receiveDelivery(input: $input) {\n      ...VariantFields\n    }\n  }\n"): (typeof documents)["\n  mutation ReceiveDelivery($input: ReceiveDeliveryInput!) {\n    receiveDelivery(input: $input) {\n      ...VariantFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation AdjustStock($input: AdjustStockInput!) {\n    adjustStock(input: $input) {\n      ...VariantFields\n    }\n  }\n"): (typeof documents)["\n  mutation AdjustStock($input: AdjustStockInput!) {\n    adjustStock(input: $input) {\n      ...VariantFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ReceiveDeliveries($input: ReceiveDeliveriesInput!) {\n    receiveDeliveries(input: $input) {\n      ...VariantFields\n    }\n  }\n"): (typeof documents)["\n  mutation ReceiveDeliveries($input: ReceiveDeliveriesInput!) {\n    receiveDeliveries(input: $input) {\n      ...VariantFields\n    }\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;