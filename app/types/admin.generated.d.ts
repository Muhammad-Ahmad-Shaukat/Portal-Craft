/* eslint-disable eslint-comments/disable-enable-pair */
/* eslint-disable eslint-comments/no-unlimited-disable */
/* eslint-disable */
import type * as AdminTypes from './admin.types.d.ts';

export type AcctAppPagesQueryVariables = AdminTypes.Exact<{ [key: string]: never; }>;


export type AcctAppPagesQuery = { customerAccountPages?: AdminTypes.Maybe<{ nodes: Array<Pick<AdminTypes.CustomerAccountAppExtensionPage, 'id' | 'title' | 'handle'>> }> };

export type AcctMenusQueryVariables = AdminTypes.Exact<{ [key: string]: never; }>;


export type AcctMenusQuery = { menus: { nodes: Array<(
      Pick<AdminTypes.Menu, 'id' | 'handle' | 'title'>
      & { items: Array<(
        Pick<AdminTypes.MenuItem, 'id' | 'title' | 'type' | 'resourceId' | 'url' | 'tags'>
        & { items: Array<(
          Pick<AdminTypes.MenuItem, 'id' | 'title' | 'type' | 'resourceId' | 'url' | 'tags'>
          & { items: Array<Pick<AdminTypes.MenuItem, 'id' | 'title' | 'type' | 'resourceId' | 'url' | 'tags'>> }
        )> }
      )> }
    )> } };

export type AcctMenuUpdateMutationVariables = AdminTypes.Exact<{
  id: AdminTypes.Scalars['ID']['input'];
  title: AdminTypes.Scalars['String']['input'];
  items: Array<AdminTypes.MenuItemUpdateInput> | AdminTypes.MenuItemUpdateInput;
}>;


export type AcctMenuUpdateMutation = { menuUpdate?: AdminTypes.Maybe<{ menu?: AdminTypes.Maybe<Pick<AdminTypes.Menu, 'id'>>, userErrors: Array<Pick<AdminTypes.MenuUpdateUserError, 'field' | 'message'>> }> };

export type AcctPublishedConfigQueryVariables = AdminTypes.Exact<{ [key: string]: never; }>;


export type AcctPublishedConfigQuery = { checkoutAndAccountsConfigurations?: AdminTypes.Maybe<{ nodes: Array<Pick<AdminTypes.CheckoutAndAccountsConfiguration, 'id' | 'isPublished'>> }> };

export type AcctOrderFragment = (
  Pick<AdminTypes.Order, 'id' | 'name' | 'createdAt' | 'processedAt' | 'cancelledAt' | 'displayFinancialStatus' | 'displayFulfillmentStatus' | 'statusPageUrl'>
  & { customer?: AdminTypes.Maybe<Pick<AdminTypes.Customer, 'id'>>, totalPriceSet: { shopMoney: Pick<AdminTypes.MoneyV2, 'amount' | 'currencyCode'> }, lineItems: { nodes: Array<(
      Pick<AdminTypes.LineItem, 'title' | 'quantity'>
      & { image?: AdminTypes.Maybe<Pick<AdminTypes.Image, 'url'>> }
    )> }, fulfillments: Array<(
    Pick<AdminTypes.Fulfillment, 'status' | 'displayStatus' | 'createdAt'>
    & { trackingInfo: Array<Pick<AdminTypes.FulfillmentTrackingInfo, 'company' | 'number' | 'url'>> }
  )>, shippingAddress?: AdminTypes.Maybe<Pick<AdminTypes.MailingAddress, 'firstName' | 'lastName' | 'address1' | 'address2' | 'city' | 'province' | 'provinceCode' | 'zip' | 'country' | 'countryCodeV2' | 'phone'>> }
);

export type CustomerOrdersQueryVariables = AdminTypes.Exact<{
  id: AdminTypes.Scalars['ID']['input'];
  first: AdminTypes.Scalars['Int']['input'];
}>;


export type CustomerOrdersQuery = { customer?: AdminTypes.Maybe<{ orders: { nodes: Array<(
        Pick<AdminTypes.Order, 'id' | 'name' | 'createdAt' | 'processedAt' | 'cancelledAt' | 'displayFinancialStatus' | 'displayFulfillmentStatus' | 'statusPageUrl'>
        & { customer?: AdminTypes.Maybe<Pick<AdminTypes.Customer, 'id'>>, totalPriceSet: { shopMoney: Pick<AdminTypes.MoneyV2, 'amount' | 'currencyCode'> }, lineItems: { nodes: Array<(
            Pick<AdminTypes.LineItem, 'title' | 'quantity'>
            & { image?: AdminTypes.Maybe<Pick<AdminTypes.Image, 'url'>> }
          )> }, fulfillments: Array<(
          Pick<AdminTypes.Fulfillment, 'status' | 'displayStatus' | 'createdAt'>
          & { trackingInfo: Array<Pick<AdminTypes.FulfillmentTrackingInfo, 'company' | 'number' | 'url'>> }
        )>, shippingAddress?: AdminTypes.Maybe<Pick<AdminTypes.MailingAddress, 'firstName' | 'lastName' | 'address1' | 'address2' | 'city' | 'province' | 'provinceCode' | 'zip' | 'country' | 'countryCodeV2' | 'phone'>> }
      )> } }> };

export type OneOrderQueryVariables = AdminTypes.Exact<{
  id: AdminTypes.Scalars['ID']['input'];
}>;


export type OneOrderQuery = { order?: AdminTypes.Maybe<(
    Pick<AdminTypes.Order, 'id' | 'name' | 'createdAt' | 'processedAt' | 'cancelledAt' | 'displayFinancialStatus' | 'displayFulfillmentStatus' | 'statusPageUrl'>
    & { customer?: AdminTypes.Maybe<Pick<AdminTypes.Customer, 'id'>>, totalPriceSet: { shopMoney: Pick<AdminTypes.MoneyV2, 'amount' | 'currencyCode'> }, lineItems: { nodes: Array<(
        Pick<AdminTypes.LineItem, 'title' | 'quantity'>
        & { image?: AdminTypes.Maybe<Pick<AdminTypes.Image, 'url'>> }
      )> }, fulfillments: Array<(
      Pick<AdminTypes.Fulfillment, 'status' | 'displayStatus' | 'createdAt'>
      & { trackingInfo: Array<Pick<AdminTypes.FulfillmentTrackingInfo, 'company' | 'number' | 'url'>> }
    )>, shippingAddress?: AdminTypes.Maybe<Pick<AdminTypes.MailingAddress, 'firstName' | 'lastName' | 'address1' | 'address2' | 'city' | 'province' | 'provinceCode' | 'zip' | 'country' | 'countryCodeV2' | 'phone'>> }
  )> };

export type InvoiceOrderQueryVariables = AdminTypes.Exact<{
  id: AdminTypes.Scalars['ID']['input'];
}>;


export type InvoiceOrderQuery = { shop: (
    Pick<AdminTypes.Shop, 'name' | 'email'>
    & { billingAddress: Pick<AdminTypes.ShopAddress, 'address1' | 'address2' | 'city' | 'province' | 'zip' | 'country'> }
  ), order?: AdminTypes.Maybe<(
    Pick<AdminTypes.Order, 'id' | 'name' | 'processedAt' | 'email' | 'displayFinancialStatus'>
    & { customer?: AdminTypes.Maybe<Pick<AdminTypes.Customer, 'id'>>, billingAddress?: AdminTypes.Maybe<Pick<AdminTypes.MailingAddress, 'name' | 'company' | 'address1' | 'address2' | 'city' | 'province' | 'zip' | 'country'>>, shippingAddress?: AdminTypes.Maybe<Pick<AdminTypes.MailingAddress, 'name' | 'company' | 'address1' | 'address2' | 'city' | 'province' | 'zip' | 'country'>>, lineItems: { nodes: Array<(
        Pick<AdminTypes.LineItem, 'title' | 'variantTitle' | 'sku' | 'quantity'>
        & { originalUnitPriceSet: { shopMoney: Pick<AdminTypes.MoneyV2, 'amount' | 'currencyCode'> }, discountedTotalSet: { shopMoney: Pick<AdminTypes.MoneyV2, 'amount' | 'currencyCode'> } }
      )> }, subtotalPriceSet?: AdminTypes.Maybe<{ shopMoney: Pick<AdminTypes.MoneyV2, 'amount' | 'currencyCode'> }>, totalDiscountsSet?: AdminTypes.Maybe<{ shopMoney: Pick<AdminTypes.MoneyV2, 'amount' | 'currencyCode'> }>, totalShippingPriceSet: { shopMoney: Pick<AdminTypes.MoneyV2, 'amount' | 'currencyCode'> }, totalTaxSet?: AdminTypes.Maybe<{ shopMoney: Pick<AdminTypes.MoneyV2, 'amount' | 'currencyCode'> }>, totalPriceSet: { shopMoney: Pick<AdminTypes.MoneyV2, 'amount' | 'currencyCode'> }, taxLines: Array<(
      Pick<AdminTypes.TaxLine, 'title' | 'rate'>
      & { priceSet: { shopMoney: Pick<AdminTypes.MoneyV2, 'amount' | 'currencyCode'> } }
    )> }
  )> };

export type CustomerCancelMutationVariables = AdminTypes.Exact<{
  orderId: AdminTypes.Scalars['ID']['input'];
  restock: AdminTypes.Scalars['Boolean']['input'];
  refundMethod?: AdminTypes.InputMaybe<AdminTypes.OrderCancelRefundMethodInput>;
}>;


export type CustomerCancelMutation = { orderCancel?: AdminTypes.Maybe<{ job?: AdminTypes.Maybe<Pick<AdminTypes.Job, 'id'>>, orderCancelUserErrors: Array<Pick<AdminTypes.OrderCancelUserError, 'field' | 'message' | 'code'>> }> };

export type CustomerAddressMutationVariables = AdminTypes.Exact<{
  input: AdminTypes.OrderInput;
}>;


export type CustomerAddressMutation = { orderUpdate?: AdminTypes.Maybe<{ order?: AdminTypes.Maybe<Pick<AdminTypes.Order, 'id'>>, userErrors: Array<Pick<AdminTypes.UserError, 'field' | 'message'>> }> };

export type CustomerTagsQueryVariables = AdminTypes.Exact<{
  id: AdminTypes.Scalars['ID']['input'];
}>;


export type CustomerTagsQuery = { customer?: AdminTypes.Maybe<Pick<AdminTypes.Customer, 'tags' | 'displayName' | 'email'>> };

export type CustomerBasicsQueryVariables = AdminTypes.Exact<{
  id: AdminTypes.Scalars['ID']['input'];
}>;


export type CustomerBasicsQuery = { customer?: AdminTypes.Maybe<(
    Pick<AdminTypes.Customer, 'displayName'>
    & { defaultEmailAddress?: AdminTypes.Maybe<Pick<AdminTypes.CustomerEmailAddress, 'emailAddress'>> }
  )> };

export type WishlistProductsQueryVariables = AdminTypes.Exact<{
  ids: Array<AdminTypes.Scalars['ID']['input']> | AdminTypes.Scalars['ID']['input'];
}>;


export type WishlistProductsQuery = { nodes: Array<AdminTypes.Maybe<(
    Pick<AdminTypes.Product, 'id' | 'title' | 'handle' | 'status' | 'onlineStoreUrl'>
    & { featuredMedia?: AdminTypes.Maybe<{ preview?: AdminTypes.Maybe<{ image?: AdminTypes.Maybe<Pick<AdminTypes.Image, 'url'>> }> }>, priceRangeV2: { minVariantPrice: Pick<AdminTypes.MoneyV2, 'amount' | 'currencyCode'> } }
  )>> };

export type ActiveSubscriptionsQueryVariables = AdminTypes.Exact<{ [key: string]: never; }>;


export type ActiveSubscriptionsQuery = { currentAppInstallation: { activeSubscriptions: Array<Pick<AdminTypes.AppSubscription, 'name' | 'status'>> } };

export type DealDiscountsQueryVariables = AdminTypes.Exact<{ [key: string]: never; }>;


export type DealDiscountsQuery = { codeDiscountNodes: { nodes: Array<(
      Pick<AdminTypes.DiscountCodeNode, 'id'>
      & { codeDiscount: (
        { __typename: 'DiscountCodeApp' }
        & Pick<AdminTypes.DiscountCodeApp, 'title' | 'status'>
        & { codes: { nodes: Array<Pick<AdminTypes.DiscountRedeemCode, 'code'>> } }
      ) | (
        { __typename: 'DiscountCodeBasic' }
        & Pick<AdminTypes.DiscountCodeBasic, 'title' | 'status'>
        & { codes: { nodes: Array<Pick<AdminTypes.DiscountRedeemCode, 'code'>> } }
      ) | (
        { __typename: 'DiscountCodeBxgy' }
        & Pick<AdminTypes.DiscountCodeBxgy, 'title' | 'status'>
        & { codes: { nodes: Array<Pick<AdminTypes.DiscountRedeemCode, 'code'>> } }
      ) | (
        { __typename: 'DiscountCodeFreeShipping' }
        & Pick<AdminTypes.DiscountCodeFreeShipping, 'title' | 'status'>
        & { codes: { nodes: Array<Pick<AdminTypes.DiscountRedeemCode, 'code'>> } }
      ) }
    )> } };

export type AppHandleQueryVariables = AdminTypes.Exact<{ [key: string]: never; }>;


export type AppHandleQuery = { currentAppInstallation: { app: Pick<AdminTypes.App, 'handle'> } };

interface GeneratedQueryTypes {
  "#graphql\n    query AcctAppPages {\n      customerAccountPages(first: 100) {\n        nodes {\n          ... on CustomerAccountAppExtensionPage { id title handle }\n        }\n      }\n    }": {return: AcctAppPagesQuery, variables: AcctAppPagesQueryVariables},
  "#graphql\n      query AcctMenus {\n        menus(first: 50) {\n          nodes {\n            id\n            handle\n            title\n            items {\n              id title type resourceId url tags\n              items {\n                id title type resourceId url tags\n                items { id title type resourceId url tags }\n              }\n            }\n          }\n        }\n      }": {return: AcctMenusQuery, variables: AcctMenusQueryVariables},
  "#graphql\n      query AcctPublishedConfig {\n        checkoutAndAccountsConfigurations(first: 20) {\n          nodes { id isPublished }\n        }\n      }": {return: AcctPublishedConfigQuery, variables: AcctPublishedConfigQueryVariables},
  "#graphql\n    #graphql\n  fragment AcctOrder on Order {\n    id\n    name\n    createdAt\n    processedAt\n    cancelledAt\n    displayFinancialStatus\n    displayFulfillmentStatus\n    statusPageUrl\n    customer { id }\n    totalPriceSet { shopMoney { amount currencyCode } }\n    lineItems(first: 5) {\n      nodes { title quantity image { url } }\n    }\n    fulfillments(first: 5) {\n      status\n      displayStatus\n      createdAt\n      trackingInfo(first: 3) { company number url }\n    }\n    shippingAddress {\n      firstName lastName address1 address2 city province provinceCode zip country countryCodeV2 phone\n    }\n  }\n\n    query CustomerOrders($id: ID!, $first: Int!) {\n      customer(id: $id) {\n        orders(first: $first, sortKey: PROCESSED_AT, reverse: true) {\n          nodes { ...AcctOrder }\n        }\n      }\n    }": {return: CustomerOrdersQuery, variables: CustomerOrdersQueryVariables},
  "#graphql\n    #graphql\n  fragment AcctOrder on Order {\n    id\n    name\n    createdAt\n    processedAt\n    cancelledAt\n    displayFinancialStatus\n    displayFulfillmentStatus\n    statusPageUrl\n    customer { id }\n    totalPriceSet { shopMoney { amount currencyCode } }\n    lineItems(first: 5) {\n      nodes { title quantity image { url } }\n    }\n    fulfillments(first: 5) {\n      status\n      displayStatus\n      createdAt\n      trackingInfo(first: 3) { company number url }\n    }\n    shippingAddress {\n      firstName lastName address1 address2 city province provinceCode zip country countryCodeV2 phone\n    }\n  }\n\n    query OneOrder($id: ID!) { order(id: $id) { ...AcctOrder } }": {return: OneOrderQuery, variables: OneOrderQueryVariables},
  "#graphql\n    query InvoiceOrder($id: ID!) {\n      shop { name email billingAddress { address1 address2 city province zip country } }\n      order(id: $id) {\n        id\n        name\n        processedAt\n        customer { id }\n        email\n        displayFinancialStatus\n        billingAddress { name company address1 address2 city province zip country }\n        shippingAddress { name company address1 address2 city province zip country }\n        lineItems(first: 100) {\n          nodes {\n            title\n            variantTitle\n            sku\n            quantity\n            originalUnitPriceSet { shopMoney { amount currencyCode } }\n            discountedTotalSet { shopMoney { amount currencyCode } }\n          }\n        }\n        subtotalPriceSet { shopMoney { amount currencyCode } }\n        totalDiscountsSet { shopMoney { amount currencyCode } }\n        totalShippingPriceSet { shopMoney { amount currencyCode } }\n        totalTaxSet { shopMoney { amount currencyCode } }\n        totalPriceSet { shopMoney { amount currencyCode } }\n        taxLines { title rate priceSet { shopMoney { amount currencyCode } } }\n      }\n    }": {return: InvoiceOrderQuery, variables: InvoiceOrderQueryVariables},
  "#graphql\n    query CustomerTags($id: ID!) { customer(id: $id) { tags displayName email } }": {return: CustomerTagsQuery, variables: CustomerTagsQueryVariables},
  "#graphql\n    query CustomerBasics($id: ID!) { customer(id: $id) { displayName defaultEmailAddress { emailAddress } } }": {return: CustomerBasicsQuery, variables: CustomerBasicsQueryVariables},
  "#graphql\n    query WishlistProducts($ids: [ID!]!) {\n      nodes(ids: $ids) {\n        ... on Product {\n          id\n          title\n          handle\n          status\n          onlineStoreUrl\n          featuredMedia { preview { image { url } } }\n          priceRangeV2 { minVariantPrice { amount currencyCode } }\n        }\n      }\n    }": {return: WishlistProductsQuery, variables: WishlistProductsQueryVariables},
  "#graphql\n      query ActiveSubscriptions {\n        currentAppInstallation {\n          activeSubscriptions { name status }\n        }\n      }": {return: ActiveSubscriptionsQuery, variables: ActiveSubscriptionsQueryVariables},
  "#graphql\n      query DealDiscounts {\n        codeDiscountNodes(first: 100, sortKey: CREATED_AT, reverse: true) {\n          nodes {\n            id\n            codeDiscount {\n              __typename\n              ... on DiscountCodeBasic { title status codes(first: 1) { nodes { code } } }\n              ... on DiscountCodeBxgy { title status codes(first: 1) { nodes { code } } }\n              ... on DiscountCodeFreeShipping { title status codes(first: 1) { nodes { code } } }\n              ... on DiscountCodeApp { title status codes(first: 1) { nodes { code } } }\n            }\n          }\n        }\n      }": {return: DealDiscountsQuery, variables: DealDiscountsQueryVariables},
  "#graphql\n      query AppHandle { currentAppInstallation { app { handle } } }": {return: AppHandleQuery, variables: AppHandleQueryVariables},
}

interface GeneratedMutationTypes {
  "#graphql\n        mutation AcctMenuUpdate($id: ID!, $title: String!, $items: [MenuItemUpdateInput!]!) {\n          menuUpdate(id: $id, title: $title, items: $items) {\n            menu { id }\n            userErrors { field message }\n          }\n        }": {return: AcctMenuUpdateMutation, variables: AcctMenuUpdateMutationVariables},
  "#graphql\n    mutation CustomerCancel($orderId: ID!, $restock: Boolean!, $refundMethod: OrderCancelRefundMethodInput) {\n      orderCancel(\n        orderId: $orderId\n        reason: CUSTOMER\n        restock: $restock\n        notifyCustomer: true\n        refundMethod: $refundMethod\n        staffNote: \"Cancelled by the customer from their account page\"\n      ) {\n        job { id }\n        orderCancelUserErrors { field message code }\n      }\n    }": {return: CustomerCancelMutation, variables: CustomerCancelMutationVariables},
  "#graphql\n    mutation CustomerAddress($input: OrderInput!) {\n      orderUpdate(input: $input) {\n        order { id }\n        userErrors { field message }\n      }\n    }": {return: CustomerAddressMutation, variables: CustomerAddressMutationVariables},
}
declare module '@shopify/admin-api-client' {
  type InputMaybe<T> = AdminTypes.InputMaybe<T>;
  interface AdminQueries extends GeneratedQueryTypes {}
  interface AdminMutations extends GeneratedMutationTypes {}
}
