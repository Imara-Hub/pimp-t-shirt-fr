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
    "\n  query AuditLog($filter: AuditLogFilter, $first: Int, $after: ID) {\n    auditLog(filter: $filter, first: $first, after: $after) {\n      items {\n        id\n        actorName\n        action\n        entityType\n        entityId\n        changes {\n          field\n          from\n          to\n        }\n        reason\n        createdAt\n      }\n      nextCursor\n    }\n  }\n": typeof types.AuditLogDocument,
    "\n  query AuditNames {\n    users {\n      id\n      name\n    }\n    products(includeInactive: true) {\n      id\n      name\n      code\n    }\n  }\n": typeof types.AuditNamesDocument,
    "\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      token\n      expiresAt\n    }\n  }\n": typeof types.LoginDocument,
    "\n  query Me {\n    me {\n      id\n      name\n      phone\n      role\n    }\n  }\n": typeof types.MeDocument,
    "\n  mutation SignUpOwner($input: SignUpOwnerInput!) {\n    signUpOwner(input: $input) {\n      token\n      expiresAt\n    }\n  }\n": typeof types.SignUpOwnerDocument,
    "\n  query SetupStatus {\n    setupStatus {\n      needsSetup\n    }\n  }\n": typeof types.SetupStatusDocument,
    "\n  fragment ProductFields on Product {\n    id\n    name\n    type\n    code\n    price\n    cost\n    lowStockLevel\n    active\n  }\n": typeof types.ProductFieldsFragmentDoc,
    "\n  query Products($search: String, $type: ProductType, $includeInactive: Boolean) {\n    products(search: $search, type: $type, includeInactive: $includeInactive) {\n      ...ProductFields\n    }\n  }\n": typeof types.ProductsDocument,
    "\n  mutation CreateProduct($input: CreateProductInput!) {\n    createProduct(input: $input) {\n      ...ProductFields\n    }\n  }\n": typeof types.CreateProductDocument,
    "\n  mutation UpdateProduct($id: ID!, $input: UpdateProductInput!) {\n    updateProduct(id: $id, input: $input) {\n      ...ProductFields\n    }\n  }\n": typeof types.UpdateProductDocument,
    "\n  fragment PrintPriceFields on PrintPrice {\n    id\n    printSize\n    sides\n    price\n    cost\n  }\n": typeof types.PrintPriceFieldsFragmentDoc,
    "\n  query Pricing {\n    printPrices {\n      ...PrintPriceFields\n    }\n    pricingSettings {\n      designFee\n      rushFee\n    }\n  }\n": typeof types.PricingDocument,
    "\n  mutation SetPrintPrice($input: SetPrintPriceInput!) {\n    setPrintPrice(input: $input) {\n      ...PrintPriceFields\n    }\n  }\n": typeof types.SetPrintPriceDocument,
    "\n  mutation UpdateFees($input: UpdatePricingSettingsInput!) {\n    updatePricingSettings(input: $input) {\n      designFee\n      rushFee\n    }\n  }\n": typeof types.UpdateFeesDocument,
    "\n  fragment CustomerFields on Customer {\n    id\n    name\n    phone\n    note\n  }\n": typeof types.CustomerFieldsFragmentDoc,
    "\n  query Customers($search: String, $first: Int!, $after: ID) {\n    customers(search: $search, first: $first, after: $after) {\n      items {\n        ...CustomerFields\n      }\n      nextCursor\n    }\n  }\n": typeof types.CustomersDocument,
    "\n  mutation CreateCustomer($input: CreateCustomerInput!) {\n    createCustomer(input: $input) {\n      ...CustomerFields\n    }\n  }\n": typeof types.CreateCustomerDocument,
    "\n  mutation UpdateCustomer($id: ID!, $input: UpdateCustomerInput!) {\n    updateCustomer(id: $id, input: $input) {\n      ...CustomerFields\n    }\n  }\n": typeof types.UpdateCustomerDocument,
    "\n  fragment StaffFields on User {\n    id\n    name\n    phone\n    role\n    active\n  }\n": typeof types.StaffFieldsFragmentDoc,
    "\n  query Staff {\n    users {\n      ...StaffFields\n    }\n  }\n": typeof types.StaffDocument,
    "\n  mutation CreateStaff($input: CreateUserInput!) {\n    createUser(input: $input) {\n      ...StaffFields\n    }\n  }\n": typeof types.CreateStaffDocument,
    "\n  mutation UpdateStaff($id: ID!, $input: UpdateUserInput!) {\n    updateUser(id: $id, input: $input) {\n      ...StaffFields\n    }\n  }\n": typeof types.UpdateStaffDocument,
    "\n  mutation DeactivateStaff($id: ID!) {\n    deactivateUser(id: $id) {\n      id\n      active\n    }\n  }\n": typeof types.DeactivateStaffDocument,
    "\n  fragment VariantFields on Variant {\n    id\n    colour\n    size\n    sku\n    onHand\n    reserved\n    available\n    low\n    product {\n      id\n      name\n      code\n    }\n  }\n": typeof types.VariantFieldsFragmentDoc,
    "\n  query Stock($productId: ID, $search: String) {\n    stock(productId: $productId, search: $search) {\n      ...VariantFields\n    }\n  }\n": typeof types.StockDocument,
    "\n  query LowStock {\n    lowStock {\n      ...VariantFields\n    }\n  }\n": typeof types.LowStockDocument,
    "\n  query StockMovements($filter: StockMovementFilter, $first: Int, $after: ID) {\n    stockMovements(filter: $filter, first: $first, after: $after) {\n      items {\n        id\n        reason\n        quantity\n        onHandAfter\n        reservedAfter\n        note\n        actorName\n        createdAt\n        variant {\n          ...VariantFields\n        }\n      }\n      nextCursor\n    }\n  }\n": typeof types.StockMovementsDocument,
    "\n  mutation ReceiveStock($input: ReceiveStockInput!) {\n    receiveStock(input: $input) {\n      ...VariantFields\n    }\n  }\n": typeof types.ReceiveStockDocument,
    "\n  mutation AdjustStock($input: AdjustStockInput!) {\n    adjustStock(input: $input) {\n      ...VariantFields\n    }\n  }\n": typeof types.AdjustStockDocument,
};
const documents: Documents = {
    "\n  query AuditLog($filter: AuditLogFilter, $first: Int, $after: ID) {\n    auditLog(filter: $filter, first: $first, after: $after) {\n      items {\n        id\n        actorName\n        action\n        entityType\n        entityId\n        changes {\n          field\n          from\n          to\n        }\n        reason\n        createdAt\n      }\n      nextCursor\n    }\n  }\n": types.AuditLogDocument,
    "\n  query AuditNames {\n    users {\n      id\n      name\n    }\n    products(includeInactive: true) {\n      id\n      name\n      code\n    }\n  }\n": types.AuditNamesDocument,
    "\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      token\n      expiresAt\n    }\n  }\n": types.LoginDocument,
    "\n  query Me {\n    me {\n      id\n      name\n      phone\n      role\n    }\n  }\n": types.MeDocument,
    "\n  mutation SignUpOwner($input: SignUpOwnerInput!) {\n    signUpOwner(input: $input) {\n      token\n      expiresAt\n    }\n  }\n": types.SignUpOwnerDocument,
    "\n  query SetupStatus {\n    setupStatus {\n      needsSetup\n    }\n  }\n": types.SetupStatusDocument,
    "\n  fragment ProductFields on Product {\n    id\n    name\n    type\n    code\n    price\n    cost\n    lowStockLevel\n    active\n  }\n": types.ProductFieldsFragmentDoc,
    "\n  query Products($search: String, $type: ProductType, $includeInactive: Boolean) {\n    products(search: $search, type: $type, includeInactive: $includeInactive) {\n      ...ProductFields\n    }\n  }\n": types.ProductsDocument,
    "\n  mutation CreateProduct($input: CreateProductInput!) {\n    createProduct(input: $input) {\n      ...ProductFields\n    }\n  }\n": types.CreateProductDocument,
    "\n  mutation UpdateProduct($id: ID!, $input: UpdateProductInput!) {\n    updateProduct(id: $id, input: $input) {\n      ...ProductFields\n    }\n  }\n": types.UpdateProductDocument,
    "\n  fragment PrintPriceFields on PrintPrice {\n    id\n    printSize\n    sides\n    price\n    cost\n  }\n": types.PrintPriceFieldsFragmentDoc,
    "\n  query Pricing {\n    printPrices {\n      ...PrintPriceFields\n    }\n    pricingSettings {\n      designFee\n      rushFee\n    }\n  }\n": types.PricingDocument,
    "\n  mutation SetPrintPrice($input: SetPrintPriceInput!) {\n    setPrintPrice(input: $input) {\n      ...PrintPriceFields\n    }\n  }\n": types.SetPrintPriceDocument,
    "\n  mutation UpdateFees($input: UpdatePricingSettingsInput!) {\n    updatePricingSettings(input: $input) {\n      designFee\n      rushFee\n    }\n  }\n": types.UpdateFeesDocument,
    "\n  fragment CustomerFields on Customer {\n    id\n    name\n    phone\n    note\n  }\n": types.CustomerFieldsFragmentDoc,
    "\n  query Customers($search: String, $first: Int!, $after: ID) {\n    customers(search: $search, first: $first, after: $after) {\n      items {\n        ...CustomerFields\n      }\n      nextCursor\n    }\n  }\n": types.CustomersDocument,
    "\n  mutation CreateCustomer($input: CreateCustomerInput!) {\n    createCustomer(input: $input) {\n      ...CustomerFields\n    }\n  }\n": types.CreateCustomerDocument,
    "\n  mutation UpdateCustomer($id: ID!, $input: UpdateCustomerInput!) {\n    updateCustomer(id: $id, input: $input) {\n      ...CustomerFields\n    }\n  }\n": types.UpdateCustomerDocument,
    "\n  fragment StaffFields on User {\n    id\n    name\n    phone\n    role\n    active\n  }\n": types.StaffFieldsFragmentDoc,
    "\n  query Staff {\n    users {\n      ...StaffFields\n    }\n  }\n": types.StaffDocument,
    "\n  mutation CreateStaff($input: CreateUserInput!) {\n    createUser(input: $input) {\n      ...StaffFields\n    }\n  }\n": types.CreateStaffDocument,
    "\n  mutation UpdateStaff($id: ID!, $input: UpdateUserInput!) {\n    updateUser(id: $id, input: $input) {\n      ...StaffFields\n    }\n  }\n": types.UpdateStaffDocument,
    "\n  mutation DeactivateStaff($id: ID!) {\n    deactivateUser(id: $id) {\n      id\n      active\n    }\n  }\n": types.DeactivateStaffDocument,
    "\n  fragment VariantFields on Variant {\n    id\n    colour\n    size\n    sku\n    onHand\n    reserved\n    available\n    low\n    product {\n      id\n      name\n      code\n    }\n  }\n": types.VariantFieldsFragmentDoc,
    "\n  query Stock($productId: ID, $search: String) {\n    stock(productId: $productId, search: $search) {\n      ...VariantFields\n    }\n  }\n": types.StockDocument,
    "\n  query LowStock {\n    lowStock {\n      ...VariantFields\n    }\n  }\n": types.LowStockDocument,
    "\n  query StockMovements($filter: StockMovementFilter, $first: Int, $after: ID) {\n    stockMovements(filter: $filter, first: $first, after: $after) {\n      items {\n        id\n        reason\n        quantity\n        onHandAfter\n        reservedAfter\n        note\n        actorName\n        createdAt\n        variant {\n          ...VariantFields\n        }\n      }\n      nextCursor\n    }\n  }\n": types.StockMovementsDocument,
    "\n  mutation ReceiveStock($input: ReceiveStockInput!) {\n    receiveStock(input: $input) {\n      ...VariantFields\n    }\n  }\n": types.ReceiveStockDocument,
    "\n  mutation AdjustStock($input: AdjustStockInput!) {\n    adjustStock(input: $input) {\n      ...VariantFields\n    }\n  }\n": types.AdjustStockDocument,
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
export function graphql(source: "\n  query AuditLog($filter: AuditLogFilter, $first: Int, $after: ID) {\n    auditLog(filter: $filter, first: $first, after: $after) {\n      items {\n        id\n        actorName\n        action\n        entityType\n        entityId\n        changes {\n          field\n          from\n          to\n        }\n        reason\n        createdAt\n      }\n      nextCursor\n    }\n  }\n"): (typeof documents)["\n  query AuditLog($filter: AuditLogFilter, $first: Int, $after: ID) {\n    auditLog(filter: $filter, first: $first, after: $after) {\n      items {\n        id\n        actorName\n        action\n        entityType\n        entityId\n        changes {\n          field\n          from\n          to\n        }\n        reason\n        createdAt\n      }\n      nextCursor\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query AuditNames {\n    users {\n      id\n      name\n    }\n    products(includeInactive: true) {\n      id\n      name\n      code\n    }\n  }\n"): (typeof documents)["\n  query AuditNames {\n    users {\n      id\n      name\n    }\n    products(includeInactive: true) {\n      id\n      name\n      code\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      token\n      expiresAt\n    }\n  }\n"): (typeof documents)["\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      token\n      expiresAt\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Me {\n    me {\n      id\n      name\n      phone\n      role\n    }\n  }\n"): (typeof documents)["\n  query Me {\n    me {\n      id\n      name\n      phone\n      role\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SignUpOwner($input: SignUpOwnerInput!) {\n    signUpOwner(input: $input) {\n      token\n      expiresAt\n    }\n  }\n"): (typeof documents)["\n  mutation SignUpOwner($input: SignUpOwnerInput!) {\n    signUpOwner(input: $input) {\n      token\n      expiresAt\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query SetupStatus {\n    setupStatus {\n      needsSetup\n    }\n  }\n"): (typeof documents)["\n  query SetupStatus {\n    setupStatus {\n      needsSetup\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment ProductFields on Product {\n    id\n    name\n    type\n    code\n    price\n    cost\n    lowStockLevel\n    active\n  }\n"): (typeof documents)["\n  fragment ProductFields on Product {\n    id\n    name\n    type\n    code\n    price\n    cost\n    lowStockLevel\n    active\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Products($search: String, $type: ProductType, $includeInactive: Boolean) {\n    products(search: $search, type: $type, includeInactive: $includeInactive) {\n      ...ProductFields\n    }\n  }\n"): (typeof documents)["\n  query Products($search: String, $type: ProductType, $includeInactive: Boolean) {\n    products(search: $search, type: $type, includeInactive: $includeInactive) {\n      ...ProductFields\n    }\n  }\n"];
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
export function graphql(source: "\n  fragment PrintPriceFields on PrintPrice {\n    id\n    printSize\n    sides\n    price\n    cost\n  }\n"): (typeof documents)["\n  fragment PrintPriceFields on PrintPrice {\n    id\n    printSize\n    sides\n    price\n    cost\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Pricing {\n    printPrices {\n      ...PrintPriceFields\n    }\n    pricingSettings {\n      designFee\n      rushFee\n    }\n  }\n"): (typeof documents)["\n  query Pricing {\n    printPrices {\n      ...PrintPriceFields\n    }\n    pricingSettings {\n      designFee\n      rushFee\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SetPrintPrice($input: SetPrintPriceInput!) {\n    setPrintPrice(input: $input) {\n      ...PrintPriceFields\n    }\n  }\n"): (typeof documents)["\n  mutation SetPrintPrice($input: SetPrintPriceInput!) {\n    setPrintPrice(input: $input) {\n      ...PrintPriceFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateFees($input: UpdatePricingSettingsInput!) {\n    updatePricingSettings(input: $input) {\n      designFee\n      rushFee\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateFees($input: UpdatePricingSettingsInput!) {\n    updatePricingSettings(input: $input) {\n      designFee\n      rushFee\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment CustomerFields on Customer {\n    id\n    name\n    phone\n    note\n  }\n"): (typeof documents)["\n  fragment CustomerFields on Customer {\n    id\n    name\n    phone\n    note\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Customers($search: String, $first: Int!, $after: ID) {\n    customers(search: $search, first: $first, after: $after) {\n      items {\n        ...CustomerFields\n      }\n      nextCursor\n    }\n  }\n"): (typeof documents)["\n  query Customers($search: String, $first: Int!, $after: ID) {\n    customers(search: $search, first: $first, after: $after) {\n      items {\n        ...CustomerFields\n      }\n      nextCursor\n    }\n  }\n"];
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
export function graphql(source: "\n  fragment StaffFields on User {\n    id\n    name\n    phone\n    role\n    active\n  }\n"): (typeof documents)["\n  fragment StaffFields on User {\n    id\n    name\n    phone\n    role\n    active\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Staff {\n    users {\n      ...StaffFields\n    }\n  }\n"): (typeof documents)["\n  query Staff {\n    users {\n      ...StaffFields\n    }\n  }\n"];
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
export function graphql(source: "\n  fragment VariantFields on Variant {\n    id\n    colour\n    size\n    sku\n    onHand\n    reserved\n    available\n    low\n    product {\n      id\n      name\n      code\n    }\n  }\n"): (typeof documents)["\n  fragment VariantFields on Variant {\n    id\n    colour\n    size\n    sku\n    onHand\n    reserved\n    available\n    low\n    product {\n      id\n      name\n      code\n    }\n  }\n"];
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
export function graphql(source: "\n  query StockMovements($filter: StockMovementFilter, $first: Int, $after: ID) {\n    stockMovements(filter: $filter, first: $first, after: $after) {\n      items {\n        id\n        reason\n        quantity\n        onHandAfter\n        reservedAfter\n        note\n        actorName\n        createdAt\n        variant {\n          ...VariantFields\n        }\n      }\n      nextCursor\n    }\n  }\n"): (typeof documents)["\n  query StockMovements($filter: StockMovementFilter, $first: Int, $after: ID) {\n    stockMovements(filter: $filter, first: $first, after: $after) {\n      items {\n        id\n        reason\n        quantity\n        onHandAfter\n        reservedAfter\n        note\n        actorName\n        createdAt\n        variant {\n          ...VariantFields\n        }\n      }\n      nextCursor\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ReceiveStock($input: ReceiveStockInput!) {\n    receiveStock(input: $input) {\n      ...VariantFields\n    }\n  }\n"): (typeof documents)["\n  mutation ReceiveStock($input: ReceiveStockInput!) {\n    receiveStock(input: $input) {\n      ...VariantFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation AdjustStock($input: AdjustStockInput!) {\n    adjustStock(input: $input) {\n      ...VariantFields\n    }\n  }\n"): (typeof documents)["\n  mutation AdjustStock($input: AdjustStockInput!) {\n    adjustStock(input: $input) {\n      ...VariantFields\n    }\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;