export interface InvoiceItem {
  id: string;
  sNo: number;
  description: string;
  hsnCode: string;
  qty: number;
  rate: number;
  amount: number;
  discount: number;
  taxableValue: number;
  igstRate: number;
  igstAmount: number;
  total: number;
  unit?: string;
  qtyUnit?: string;
  rateUnit?: string;
}

export interface InvoiceParty {
  name: string;
  address: string;
  mob: string;
  district: string;
  gstin: string;
  state: string;
  code: string;
}

export interface Invoice {
  // Config
  invoiceNumber: string;
  date: Date;
  
  // Transport & Supply
  transportMode: string;
  vehicleNumber: string;
  placeOfSupply: string;

  // Parties
  billTo: InvoiceParty;
  shipTo: InvoiceParty;

  // Items
  items: InvoiceItem[];

  // Global Tax Rates
  cgstRate: number;
  sgstRate: number;
  igstRate: number;

  // Totals Cache
  totalQty: number;
  totalAmount: number;
  totalDiscount: number;
  totalTaxableValue: number;
  totalCgstAmount: number;
  totalSgstAmount: number;
  totalIgstAmount: number;
  grandTotal: number;
  amountInWords: string;

  // Manual Override Toggle
  isManualOverride?: boolean;

  // Bank (Could be static in HTML, but putting in model gives user control)
  bankAcNo: string;
  bankIfsc: string;
  bankName: string;
  bankBranch: string;
}
