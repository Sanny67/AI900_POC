import { AzureKeyCredential, DocumentAnalysisClient } from '@azure/ai-form-recognizer';

/**
 * POST /api/analyze-invoice
 *
 * Receives a multipart/form-data request with an invoice file,
 * sends it to Azure Document Intelligence using the prebuilt-invoice model,
 * and returns the extracted structured fields.
 */
export async function POST(request) {
  try {
    // --- 1. Parse the uploaded file from the request ---
    const formData = await request.formData();
    const file = formData.get('invoice');

    if (!file) {
      return Response.json({ error: 'No file uploaded.' }, { status: 400 });
    }

    // Convert the file to an ArrayBuffer so we can pass it to Azure SDK
    const fileBuffer = await file.arrayBuffer();
    const fileBytes = new Uint8Array(fileBuffer);

    // --- 2. Validate Azure credentials from environment variables ---
    const endpoint = process.env.AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT;
    const apiKey = process.env.AZURE_DOCUMENT_INTELLIGENCE_KEY;

    if (!endpoint || !apiKey) {
      return Response.json(
        { error: 'Azure credentials are not configured. Check your .env.local file.' },
        { status: 500 }
      );
    }

    // --- 3. Initialize the Azure Document Intelligence client ---
    const client = new DocumentAnalysisClient(endpoint, new AzureKeyCredential(apiKey));

    // --- 4. Send the document to Azure using the prebuilt-invoice model ---
    // beginAnalyzeDocument returns a poller; we await it to completion
    const poller = await client.beginAnalyzeDocument('prebuilt-invoice', fileBytes, {
      contentType: file.type || 'application/pdf',
    });

    const result = await poller.pollUntilDone();

    // --- 5. Extract and normalize the relevant fields from the result ---
    if (!result.documents || result.documents.length === 0) {
      return Response.json({ error: 'No invoice data could be extracted from the document.' }, { status: 422 });
    }

    // The prebuilt-invoice model returns one document per detected invoice
    const invoice = result.documents[0];
    const fields = invoice.fields;

    // Helper to safely pull the value from a field object
    const getFieldValue = (field) => {
      if (!field) return null;
      // Fields can be currency, date, string, array, etc.
      return field.value ?? field.content ?? null;
    };

    const formatDateValue = (value) => {
      if (!value) return null;

      const date = value instanceof Date ? value : new Date(value);
      if (Number.isNaN(date.getTime())) return null;

      return new Intl.DateTimeFormat('en-CA', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(date);
    };

    const getDateValue = (field) => {
      if (!field) return null;
      const raw = field.value ?? field.valueDate ?? field.content ?? null;
      return formatDateValue(raw) ?? (typeof raw === 'string' ? raw : null);
    };

    const getAddressValue = (field) => {
      if (!field) return null;

      const value = field.value ?? null;
      if (typeof value === 'string' && value.trim()) {
        return value.trim();
      }

      if (value && typeof value === 'object') {
        const standardParts = [
          value.streetAddress,
          value.city,
          value.state,
          value.postalCode,
          value.countryRegion,
        ].filter(Boolean);

        if (standardParts.length > 0) {
          return standardParts.join(', ');
        }
      }

      if (typeof field.content === 'string' && field.content.trim()) {
        return field.content.trim();
      }

      return null;
    };

    // Helper to format currency fields
    const getCurrencyValue = (field) => {
      if (!field || !field.value) return null;
      const { amount, currencySymbol, currencyCode } = field.value;
      if (amount == null) return null;
      return {
        amount,
        currencySymbol: currencySymbol ?? '',
        currencyCode: currencyCode ?? '',
        formatted: `${currencySymbol ?? ''}${amount} ${currencyCode ?? ''}`.trim(),
      };
    };

    // Helper to extract line items from the invoice
    const getLineItems = (itemsField) => {
      if (!itemsField || !itemsField.values) return [];
      return itemsField.values.map((item) => {
        const itemFields = item.value ?? {};
        return {
          description: getFieldValue(itemFields.Description),
          quantity: getFieldValue(itemFields.Quantity),
          unitPrice: getCurrencyValue(itemFields.UnitPrice),
          amount: getCurrencyValue(itemFields.Amount),
        };
      });
    };

    // Build a clean, structured response object
    const extractedData = {
      // Vendor / Supplier info
      vendorName: getFieldValue(fields.VendorName),
      vendorAddress: getAddressValue(fields.VendorAddress),
      vendorTaxId: getFieldValue(fields.VendorTaxId),

      // Customer / Bill-to info
      customerName: getFieldValue(fields.CustomerName),
      customerAddress: getAddressValue(fields.BillingAddress),

      // Invoice metadata
      invoiceId: getFieldValue(fields.InvoiceId),
      invoiceDate: getDateValue(fields.InvoiceDate),
      dueDate: getDateValue(fields.DueDate),
      purchaseOrder: getFieldValue(fields.PurchaseOrder),

      // Amounts
      subtotal: getCurrencyValue(fields.SubTotal),
      totalTax: getCurrencyValue(fields.TotalTax),
      totalAmount: getCurrencyValue(fields.InvoiceTotal),
      amountDue: getCurrencyValue(fields.AmountDue),

      // Line items
      lineItems: getLineItems(fields.Items),

      // Confidence score for the overall document
      confidence: invoice.confidence,
    };

    return Response.json({ success: true, data: extractedData });
  } catch (error) {
    console.error('Azure Document Intelligence error:', error);

    // Return a helpful error message
    return Response.json(
      {
        error: 'Failed to analyze the document.',
        details: error.message,
      },
      { status: 500 }
    );
  }
}
