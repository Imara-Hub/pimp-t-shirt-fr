import { graphql } from '@/gql';

/** Every product field the screens use, so queries and mutations keep the cache complete. */
export const ProductFieldsFragment = graphql(`
  fragment ProductFields on Product {
    id
    name
    type
    category {
      id
      name
      active
    }
    colours {
      name
      key
      hex
    }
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

export const CategoriesDocument = graphql(`
  query Categories($includeInactive: Boolean) {
    categories(includeInactive: $includeInactive) {
      id
      name
      active
    }
  }
`);

export const CreateCategoryDocument = graphql(`
  mutation CreateCategory($input: CreateCategoryInput!) {
    createCategory(input: $input) {
      id
      name
      active
    }
  }
`);

export const UpdateCategoryDocument = graphql(`
  mutation UpdateCategory($id: ID!, $input: UpdateCategoryInput!) {
    updateCategory(id: $id, input: $input) {
      id
      name
      active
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

export const PricingDocument = graphql(`
  query Pricing {
    pricingSettings {
      designFee
      rushFee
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

export const ImportProductsDocument = graphql(`
  mutation ImportProducts($input: ImportProductsInput!) {
    importProducts(input: $input) {
      created {
        ...ProductFields
      }
      skipped
    }
  }
`);
