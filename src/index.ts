import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { z } from "zod";
import * as http from "http";
import * as url from "url";
import dotenv from "dotenv";

import {
  createProduct,
  updateProduct,
  listProducts,
  addImageByUrl,
  addImageByBase64,
  listCustomCollections,
  addProductToCollection,
} from "./shopify";

dotenv.config();

const server = new McpServer({
  name: "shopify-emily",
  version: "1.0.0",
});

// ── Tool: create_product ─────────────────────────────────────────────────────
server.tool(
  "create_product",
  "Create a new product in the Shopify store (emily.bg). Creates it as draft by default.",
  {
    title: z.string().describe("Product title (can be in Bulgarian)"),
    description_html: z
      .string()
      .describe("Product description as HTML (can be in Bulgarian)"),
    price: z.string().describe('Price in BGN, e.g. "29.90"'),
    sku: z.string().optional().describe("SKU code (optional)"),
    product_type: z
      .string()
      .optional()
      .describe(
        "Product type e.g. Гривна, Обеца, Колие, Пръстен, Глезенник, Пиърсинг"
      ),
    tags: z
      .string()
      .optional()
      .describe("Comma-separated tags e.g. гривна,сребро,дамски"),
    status: z
      .enum(["active", "draft"])
      .optional()
      .default("draft")
      .describe("active = visible in store, draft = hidden"),
  },
  async ({ title, description_html, price, sku, product_type, tags, status }) => {
    try {
      const product = await createProduct({
        title,
        body_html: description_html,
        product_type,
        tags,
        status,
        variants: [{ price, sku }],
      });
      return {
        content: [
          {
            type: "text",
            text: `✅ Product created!\nID: ${product.id}\nTitle: ${product.title}\nStatus: ${product.status}\nURL: https://admin.shopify.com/store/products/${product.id}`,
          },
        ],
      };
    } catch (err: any) {
      return { content: [{ type: "text", text: `❌ Error: ${err.message}` }] };
    }
  }
);

// ── Tool: upload_product_image_url ───────────────────────────────────────────
server.tool(
  "upload_product_image_url",
  "Upload a product image from a public URL to an existing Shopify product",
  {
    product_id: z.string().describe("Shopify product ID"),
    image_url: z.string().url().describe("Public URL of the image"),
    alt_text: z
      .string()
      .optional()
      .describe("Alt text for the image (SEO, can be in Bulgarian)"),
  },
  async ({ product_id, image_url, alt_text }) => {
    try {
      const image = await addImageByUrl(product_id, image_url, alt_text);
      return {
        content: [
          {
            type: "text",
            text: `✅ Image uploaded!\nImage ID: ${image.id}\nSrc: ${image.src}`,
          },
        ],
      };
    } catch (err: any) {
      return { content: [{ type: "text", text: `❌ Error: ${err.message}` }] };
    }
  }
);

// ── Tool: upload_product_image_base64 ────────────────────────────────────────
server.tool(
  "upload_product_image_base64",
  "Upload a product image from base64 data to an existing Shopify product",
  {
    product_id: z.string().describe("Shopify product ID"),
    base64_data: z.string().describe("Base64-encoded image data (no data: prefix)"),
    filename: z.string().describe('Filename e.g. "grivna-sребро-001.jpg"'),
    alt_text: z.string().optional().describe("Alt text for the image"),
  },
  async ({ product_id, base64_data, filename, alt_text }) => {
    try {
      const image = await addImageByBase64(
        product_id,
        base64_data,
        filename,
        alt_text
      );
      return {
        content: [
          {
            type: "text",
            text: `✅ Image uploaded!\nImage ID: ${image.id}\nSrc: ${image.src}`,
          },
        ],
      };
    } catch (err: any) {
      return { content: [{ type: "text", text: `❌ Error: ${err.message}` }] };
    }
  }
);

// ── Tool: list_collections ───────────────────────────────────────────────────
server.tool(
  "list_collections",
  "List all custom collections in the store so products can be assigned to the right one",
  {},
  async () => {
    try {
      const collections = await listCustomCollections();
      const lines = collections.map(
        (c: any) => `• ${c.title} (ID: ${c.id})`
      );
      return {
        content: [
          {
            type: "text",
            text: `📂 Collections:\n${lines.join("\n")}`,
          },
        ],
      };
    } catch (err: any) {
      return { content: [{ type: "text", text: `❌ Error: ${err.message}` }] };
    }
  }
);

// ── Tool: add_to_collection ──────────────────────────────────────────────────
server.tool(
  "add_to_collection",
  "Add an existing product to a collection",
  {
    product_id: z.string().describe("Shopify product ID"),
    collection_id: z.string().describe("Collection ID (get from list_collections)"),
  },
  async ({ product_id, collection_id }) => {
    try {
      await addProductToCollection(product_id, collection_id);
      return {
        content: [
          {
            type: "text",
            text: `✅ Product ${product_id} added to collection ${collection_id}`,
          },
        ],
      };
    } catch (err: any) {
      return { content: [{ type: "text", text: `❌ Error: ${err.message}` }] };
    }
  }
);

// ── Tool: update_product ─────────────────────────────────────────────────────
server.tool(
  "update_product",
  "Update fields of an existing product (title, description, price, tags, status)",
  {
    product_id: z.string().describe("Shopify product ID to update"),
    title: z.string().optional(),
    description_html: z.string().optional(),
    tags: z.string().optional(),
    status: z.enum(["active", "draft", "archived"]).optional(),
  },
  async ({ product_id, title, description_html, tags, status }) => {
    try {
      const product = await updateProduct(product_id, {
        title,
        body_html: description_html,
        tags,
        status,
      });
      return {
        content: [
          {
            type: "text",
            text: `✅ Product updated!\nTitle: ${product.title}\nStatus: ${product.status}`,
          },
        ],
      };
    } catch (err: any) {
      return { content: [{ type: "text", text: `❌ Error: ${err.message}` }] };
    }
  }
);

// ── Tool: list_products ──────────────────────────────────────────────────────
server.tool(
  "list_products",
  "List recent products in the store",
  {
    limit: z
      .number()
      .min(1)
      .max(50)
      .optional()
      .default(10)
      .describe("How many products to return (max 50)"),
  },
  async ({ limit }) => {
    try {
      const products = await listProducts(limit);
      const lines = products.map(
        (p: any) =>
          `• [${p.status.toUpperCase()}] ${p.title} — ID: ${p.id} — ${p.variants[0]?.price ?? "?"} BGN`
      );
      return {
        content: [
          {
            type: "text",
            text: `🛍 Products (${products.length}):\n${lines.join("\n")}`,
          },
        ],
      };
    } catch (err: any) {
      return { content: [{ type: "text", text: `❌ Error: ${err.message}` }] };
    }
  }
);

// ── HTTP server with SSE transport ───────────────────────────────────────────
const PORT = parseInt(process.env.PORT ?? "3000", 10);

const transports: Record<string, SSEServerTransport> = {};

const httpServer = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url ?? "", true);

  // CORS headers (needed for Claude.ai to connect)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  // SSE endpoint — Claude connects here
  if (req.method === "GET" && parsedUrl.pathname === "/sse") {
    const transport = new SSEServerTransport("/message", res);
    transports[transport.sessionId] = transport;
    res.on("close", () => delete transports[transport.sessionId]);
    await server.connect(transport);
    return;
  }

  // Message endpoint — Claude sends tool calls here
  if (req.method === "POST" && parsedUrl.pathname === "/message") {
    const sessionId = parsedUrl.query.sessionId as string;
    const transport = transports[sessionId];
    if (!transport) {
      res.writeHead(404);
      res.end("Session not found");
      return;
    }
    await transport.handlePostMessage(req, res);
    return;
  }

  // Health check
  if (parsedUrl.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", server: "shopify-emily-mcp" }));
    return;
  }

  res.writeHead(404);
  res.end("Not found");
});

httpServer.listen(PORT, () => {
  console.log(`🚀 Shopify MCP Server running on http://localhost:${PORT}`);
  console.log(`   SSE endpoint: http://localhost:${PORT}/sse`);
  console.log(`   Health check: http://localhost:${PORT}/health`);
});
