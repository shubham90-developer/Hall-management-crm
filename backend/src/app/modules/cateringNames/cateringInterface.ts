import { Document, Model } from "mongoose";

// Per-company invoice number format. Optional on a company: when a company
// has none, invoices fall back to the global User.invoiceNoSettings counter.
export interface ICateringInvoiceNoSettings {
  prefix: string;
  separator: string;
  includeMonth: boolean;
  suffix: string;
  lastSeq: number;
}

export interface ICateringCompany extends Document {
  cateringCompanyName: string;
  // --- NEW (all optional, so existing companies stay valid) ---
  phone?: string;
  email?: string;
  gstNo?: string;
  hsnNo?: string;
  address?: string;
  gstPercent?: number;
  gstType?: "Regular" | "Composition";
  invoiceNoSettings?: ICateringInvoiceNoSettings;
  // ------------------------------------------------------------
  status: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICateringCompanyModel extends Model<ICateringCompany> {
  // Atomically bumps the company's own counter and returns the new number,
  // or null when the company has no invoiceNoSettings (caller falls back).
  generateInvoiceNo(companyId: string): Promise<string | null>;
}
