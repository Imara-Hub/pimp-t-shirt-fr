import { graphql } from '@/gql';

/** Every product field the screens use, so queries and mutations keep the cache complete. */
export const ProductFieldsFragment = graphql(`
  fragment ProductFields on Product {
    id
    name
    type
    code
    price
    cost
    lowStockLevel
    active
  }
`);

export const ProductsDocument = graphql(`
  query Products($search: String, $type: ProductType, $includeInactive: Boolean) {
    products(search: $search, type: $type, includeInactive: $includeInactive) {
      ...ProductFields
    }
  }
`);

export const CreateProductDocument = graphql(`
  mutation CreateProduct($input: CreateProductInput!) {
    createProduct(input: $input) {
      ...ProductFields
    }
  }
`);

export const UpdateProductDocument = graphql(`
  mutation UpdateProduct($id: ID!, $input: UpdateProductInput!) {
    updateProduct(id: $id, input: $input) {
      ...ProductFields
    }
  }
`);

export const PrintPriceFieldsFragment = graphql(`
  fragment PrintPriceFields on PrintPrice {
    id
    printSize
    sides
    price
    cost
  }
`);

export const PricingDocument = graphql(`
  query Pricing {
    printPrices {
      ...PrintPriceFields
    }
    pricingSettings {
      designFee
      rushFee
    }
  }
`);

export const SetPrintPriceDocument = graphql(`
  mutation SetPrintPrice($input: SetPrintPriceInput!) {
    setPrintPrice(input: $input) {
      ...PrintPriceFields
    }
  }
`);

export const UpdateFeesDocument = graphql(`
  mutation UpdateFees($input: UpdatePricingSettingsInput!) {
    updatePricingSettings(input: $input) {
      designFee
      rushFee
    }
  }
`);
