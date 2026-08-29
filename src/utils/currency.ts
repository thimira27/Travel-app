/**
 * ============================================================================
 * CURRENCY & BILLING FINANCIAL CALCULATION UTILITIES
 * ============================================================================
 * 
 * This module provides functions for formatting currency in Sri Lankan Rupees (LKR),
 * computing line item subtotals, calculating grand totals with agency discounts 
 * and Tourism Development Levy (TDL) tax, and converting numbers into words 
 * according to the South Asian numbering system (Crore, Lakh, Thousand).
 */

import { BillItem, BillSummary } from '../types';

/**
 * Formats a numeric value into a standard Sri Lankan Rupee currency string.
 * Example: 1500000 -> "LKR 1,500,000.00"
 * 
 * @param amount - The numeric monetary value in LKR.
 * @param includeDecimals - Whether to format with two decimal places (default: true).
 * @returns Formatted currency string with 'LKR' prefix.
 */
export function formatLKR(amount: number | undefined | null, includeDecimals = true): string {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return 'LKR 0.00';
  }
  const formatted = new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: includeDecimals ? 2 : 0,
  }).format(amount);
  return `LKR ${formatted}`;
}

/**
 * Formats a numeric value with the traditional 'Rs.' prefix without decimals
 * for compact tables and high-density summary views.
 * Example: 45000 -> "Rs. 45,000"
 * 
 * @param amount - The numeric monetary value in LKR.
 * @returns Compact formatted string with 'Rs.' prefix.
 */
export function formatRs(amount: number | undefined | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return 'Rs. 0';
  }
  return `Rs. ${new Intl.NumberFormat('en-LK', { maximumFractionDigits: 0 }).format(amount)}`;
}

/**
 * Calculates the total cost for an individual reservation item based on:
 * Subtotal = Rate per Night * Number of Nights * Quantity (Rooms)
 * 
 * @param item - Partial BillItem containing rate, nights, and quantity.
 * @returns Computed subtotal in LKR.
 */
export function calculateItemSubtotal(item: Partial<BillItem>): number {
  const rate = Number(item.rate) || 0;
  const nights = Number(item.nights) > 0 ? Number(item.nights) : 1;
  const qty = Number(item.quantity) > 0 ? Number(item.quantity) : 1;

  return rate * nights * qty;
}

/**
 * Calculates the comprehensive billing summary across all reservation items:
 * 1. Items Subtotal = Sum of (Rate * Nights * Rooms) for all items.
 * 2. Gross Amount = Items Subtotal.
 * 3. Discount Amount = Gross Amount * (Discount % / 100).
 * 4. Taxable Base = Gross Amount - Discount Amount.
 * 5. TDL Tax Amount = Taxable Base * (TDL Rate % / 100)  [Standard: 1% Tourism Development Levy].
 * 6. Net Payable Amount = Taxable Base + TDL Tax Amount.
 * 
 * @param items - Array of reservation BillItems.
 * @param discountPercentage - Negotiated B2B discount percentage (e.g. 5 for 5%).
 * @param taxTdlRate - Sri Lanka Tourism Development Levy rate (default: 1%).
 * @returns BillSummary object with all computed financial breakdowns.
 */
export function calculateBillSummary(items: BillItem[], discountPercentage = 0, taxTdlRate = 1): BillSummary {
  let itemsSubtotal = 0;

  // Compute total across all line items
  for (const item of items) {
    const rate = Number(item.rate) || 0;
    const nights = Number(item.nights) > 0 ? Number(item.nights) : 1;
    const qty = Number(item.quantity) > 0 ? Number(item.quantity) : 1;
    const itemTotal = Number(item.subtotal) || (rate * nights * qty);
    
    itemsSubtotal += itemTotal;
  }

  const grossAmount = itemsSubtotal;
  const discountAmount = grossAmount * ((Number(discountPercentage) || 0) / 100);
  const amountAfterDiscount = Math.max(0, grossAmount - discountAmount);
  
  // Apply Sri Lanka Tourism Development Levy (TDL) on the discounted base
  const taxTdlAmount = amountAfterDiscount * ((Number(taxTdlRate) || 0) / 100);
  const netPayableAmount = amountAfterDiscount + taxTdlAmount;

  return {
    itemsSubtotal,
    grossAmount,
    discountPercentage: Number(discountPercentage) || 0,
    discountAmount,
    taxTdlRate: Number(taxTdlRate) || 0,
    taxTdlAmount,
    netPayableAmount,
  };
}

/**
 * Converts a numeric LKR amount into formal English words formatted 
 * according to the South Asian / Sri Lankan financial numbering system:
 * - 1 Crore = 10,000,000 (10 Million)
 * - 1 Lakh = 100,000 (100 Thousand)
 * - 1 Thousand = 1,000
 * 
 * Used on official PDF Reservation Vouchers and Invoices for legal clarity.
 * Example: 1545000 -> "Sri Lankan Rupees Fifteen Lakh Forty Five Thousand Only"
 * 
 * @param amount - The numeric monetary value to convert.
 * @returns Formal written currency representation.
 */
export function numberToWordsLKR(amount: number): string {
  const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  /**
   * Helper to convert numbers 1 to 999 into words.
   */
  function convertChunk(num: number): string {
    let str = '';
    if (num >= 100) {
      str += units[Math.floor(num / 100)] + ' Hundred ';
      num %= 100;
    }
    if (num >= 20) {
      str += tens[Math.floor(num / 10)] + ' ';
      num %= 10;
    }
    if (num > 0) {
      str += units[num] + ' ';
    }
    return str.trim();
  }

  const rounded = Math.floor(amount);
  if (rounded === 0) return 'Zero Sri Lankan Rupees Only';

  let result = '';
  const crore = Math.floor(rounded / 10000000);
  const lakh = Math.floor((rounded % 10000000) / 100000);
  const thousand = Math.floor((rounded % 100000) / 1000);
  const remainder = rounded % 1000;

  if (crore > 0) result += convertChunk(crore) + ' Crore ';
  if (lakh > 0) result += convertChunk(lakh) + ' Lakh ';
  if (thousand > 0) result += convertChunk(thousand) + ' Thousand ';
  if (remainder > 0) result += convertChunk(remainder);

  return `Sri Lankan Rupees ${result.trim()} Only`;
}
