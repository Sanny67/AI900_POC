# Azure AI Invoice Extractor — POC

A minimal Proof of Concept demonstrating **Azure AI Document Intelligence** (formerly Form Recognizer) for automated invoice field extraction using Next.js App Router.

---

## What it does

Upload a PDF or image of an invoice → the app sends it to Azure's `prebuilt-invoice` model → extracted fields (vendor, invoice ID, dates, amounts, line items) are displayed in a structured UI.

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 14 (App Router) |
| Runtime | Node.js |
| Language | JavaScript |
| Azure SDK | `@azure/ai-form-recognizer` v5 |
| Styling | Plain CSS (no UI library) |

---

## Project Structure

```
azure-ai-invoice-poc/
├── app/
│   ├── api/
│   │   └── analyze-invoice/
│   │       └── route.js        ← API route: calls Azure SDK
│   ├── globals.css             ← All styles
│   ├── layout.js               ← Root layout
│   └── page.js                 ← Home page
├── components/
│   ├── UploadForm.js           ← File picker + submit button
│   └── ResultViewer.js         ← Renders extracted invoice fields
├── .env.example                ← Environment variable template
├── next.config.js
├── package.json
└── README.md
```

---

## Prerequisites

- Node.js 18+
- An **Azure subscription** with a **Document Intelligence** resource created
  - Free tier (F0) works fine for this POC
  - Create one at: [portal.azure.com](https://portal.azure.com) → "Create a resource" → "Document Intelligence"

---

## Setup

### 1. Clone / copy the project

```bash
cd azure-ai-invoice-poc
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Azure credentials

Copy the example env file and fill in your values:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT=https://your-resource.cognitiveservices.azure.com/
AZURE_DOCUMENT_INTELLIGENCE_KEY=your_32_char_api_key_here
```

**Where to find these values:**
1. Go to [portal.azure.com](https://portal.azure.com)
2. Open your Document Intelligence resource
3. Navigate to **Keys and Endpoint** in the left sidebar
4. Copy **Endpoint** and **KEY 1**

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Testing

### With a real invoice

Upload any PDF or image of an invoice using the file picker.

### With a sample invoice

Microsoft provides sample invoices for testing:
- [Sample Invoice PDF](https://raw.githubusercontent.com/Azure-Samples/cognitive-services-REST-api-samples/master/curl/form-recognizer/sample-invoice.pdf)

Download it and upload it through the UI to verify everything works.

### Expected extracted fields

| Field | Description |
|-------|-------------|
| Vendor Name | Supplier company name |
| Invoice ID | Invoice number / reference |
| Invoice Date | Date the invoice was issued |
| Due Date | Payment due date |
| Subtotal | Amount before tax |
| Total Tax | Tax amount |
| Invoice Total | Grand total |
| Amount Due | Final amount owed |
| Line Items | Individual product/service rows |

---

## API Route

**POST** `/api/analyze-invoice`

Accepts `multipart/form-data` with a field named `invoice`.

**Success response:**
```json
{
  "success": true,
  "data": {
    "vendorName": "Contoso Ltd.",
    "invoiceId": "INV-2024-001",
    "invoiceDate": "2024-01-15",
    "totalAmount": { "amount": 1250.00, "formatted": "$1,250.00 USD" },
    "lineItems": [ ... ],
    "confidence": 0.95
  }
}
```

**Error response:**
```json
{
  "error": "Description of what went wrong.",
  "details": "Raw error message"
}
```

---

## Supported File Types

| Format | MIME Type |
|--------|-----------|
| PDF | `application/pdf` |
| JPEG | `image/jpeg` |
| PNG | `image/png` |
| TIFF | `image/tiff` |
| BMP | `image/bmp` |

Maximum file size: **10 MB**

---

## Limitations (POC scope)

- No authentication
- No database / persistence
- No multi-page result pagination
- Single file at a time
- Results are not cached

These are intentional — this is a demo, not a production system.

---

## Build for production

```bash
npm run build
npm start
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `Azure credentials are not configured` | Check `.env.local` exists with correct values |
| `401 Unauthorized` from Azure | Verify your API key is correct |
| `No invoice data could be extracted` | Ensure the document is a clear, readable invoice |
| File upload fails silently | Check browser console and server logs |
