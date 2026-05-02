# Shopify MCP Server — emily.bg

A local MCP server that lets Claude create and manage Shopify products directly from chat.

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create your .env file

```bash
cp .env.example .env
```

Then fill in your values:

```
SHOPIFY_STORE_DOMAIN=emily-bg.myshopify.com
SHOPIFY_ACCESS_TOKEN=shpat_xxxxxxxx
PORT=3000
```

**Where to get your access token:**
1. Shopify Admin → Settings → Apps and sales channels
2. Develop apps → Create an app (or open existing Custom App)
3. Configuration → Admin API scopes → enable:
   - `write_products`, `read_products`
   - `write_inventory`, `read_inventory`
4. API credentials → Install app → copy "Admin API access token"

### 3. Run the server

Development mode:
```bash
npm run dev
```

Production (after build):
```bash
npm run build
npm start
```

### 4. Connect to Claude.ai

1. Go to **Claude.ai → Settings → Integrations**
2. Add MCP server URL: `http://localhost:3000/sse`
3. Claude will now have access to all Shopify tools

## Available Tools

| Tool | Description |
|---|---|
| `create_product` | Create a new product (draft by default) |
| `upload_product_image_url` | Attach image from public URL |
| `upload_product_image_base64` | Attach image from base64 data |
| `list_collections` | List all collections with their IDs |
| `add_to_collection` | Assign product to a collection |
| `update_product` | Edit title, description, price, tags, status |
| `list_products` | Browse existing products |

## Typical Workflow in Claude

1. Share a jewelry photo in Claude chat
2. "Create a listing for this bracelet in Bulgarian, assign to ГРИВНИ collection, price 39.90 BGN"
3. Claude calls `create_product` → then `add_to_collection`
4. Product is created as draft in your Shopify store
5. Review in admin, then activate
