import fetch from "node-fetch";

const SHOPIFY_API_VERSION = "2024-01";

function getBaseUrl(): string {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  if (!domain) throw new Error("SHOPIFY_STORE_DOMAIN is not set");
  return `https://${domain}/admin/api/${SHOPIFY_API_VERSION}`;
}

function getHeaders() {
  const token = process.env.SHOPIFY_ACCESS_TOKEN;
  if (!token) throw new Error("SHOPIFY_ACCESS_TOKEN is not set");
  return {
    "Content-Type": "application/json",
    "X-Shopify-Access-Token": token,
  };
}

async function shopifyRequest(
  method: string,
  endpoint: string,
  body?: object
): Promise<any> {
  const url = `${getBaseUrl()}${endpoint}`;
  const res = await fetch(url, {
    method,
    headers: getHeaders(),
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Shopify API error ${res.status}: ${text}`);
  }

  return res.json();
}

// ── Products ────────────────────────────────────────────────────────────────

export interface CreateProductInput {
  title: string;
  body_html: string;
  vendor?: string;
  product_type?: string;
  tags?: string;
  status?: "active" | "draft" | "archived";
  variants?: Array<{ price: string; sku?: string }>;
}

export async function createProduct(input: CreateProductInput) {
  const data = await shopifyRequest("POST", "/products.json", {
    product: {
      title: input.title,
      body_html: input.body_html,
      vendor: input.vendor ?? "emily.bg",
      product_type: input.product_type ?? "",
      tags: input.tags ?? "",
      status: input.status ?? "draft",
      variants: input.variants ?? [{ price: "0.00" }],
    },
  });
  return data.product;
}

export async function updateProduct(
  productId: string,
  fields: Partial<CreateProductInput>
) {
  const data = await shopifyRequest("PUT", `/products/${productId}.json`, {
    product: { id: productId, ...fields },
  });
  return data.product;
}

export async function listProducts(limit = 20) {
  const data = await shopifyRequest(
    "GET",
    `/products.json?limit=${limit}&status=any`
  );
  return data.products;
}

// ── Images ──────────────────────────────────────────────────────────────────

export async function addImageByUrl(productId: string, imageUrl: string, altText?: string) {
  const data = await shopifyRequest(
    "POST",
    `/products/${productId}/images.json`,
    {
      image: {
        src: imageUrl,
        alt: altText ?? "",
      },
    }
  );
  return data.image;
}

export async function addImageByBase64(
  productId: string,
  base64Data: string,
  filename: string,
  altText?: string
) {
  const data = await shopifyRequest(
    "POST",
    `/products/${productId}/images.json`,
    {
      image: {
        attachment: base64Data,
        filename,
        alt: altText ?? "",
      },
    }
  );
  return data.image;
}

// ── Collections ─────────────────────────────────────────────────────────────

export async function listCustomCollections() {
  const data = await shopifyRequest(
    "GET",
    "/custom_collections.json?limit=50"
  );
  return data.custom_collections;
}

export async function addProductToCollection(
  productId: string,
  collectionId: string
) {
  const data = await shopifyRequest("POST", "/collects.json", {
    collect: { product_id: productId, collection_id: collectionId },
  });
  return data.collect;
}
