/**
 * ============================================================================
 * TYPE DEFINITIONS FOR LANKADMC INBOUND TOURISM & BILLING SUITE
 * ============================================================================
 * 
 * This module defines all core domain models, TypeScript interfaces, and union 
 * types used throughout the LankaDMC application.
 * 
 * Architecture Overview:
 * - Inquiry: Aggregate root representing a tour lead, business specs, and billing.
 * - BusinessDetails: Customer, agent, itinerary dates, pax, and travel routing.
 * - BillItem: Individual hotel reservation or service line item in the voucher.
 * - BillSummary: Financial calculations (subtotal, agency discount, TDL tax, net total).
 * - User: Inbound travel consultants and managers operating the system.
 */

/**
 * Status lifecycle of a Business Inquiry:
 * - 'DRAFT': Editable by consultants, can be modified, saved, or deleted.
 * - 'FINALIZED': Permanently locked and signed. Immutable in the SQLite database.
 */
export type InquiryStatus = 'DRAFT' | 'FINALIZED';

/**
 * Acquisition channels and business sources for inbound Sri Lankan tourism leads.
 */
export type BusinessSource = 
  | 'B2B Partner Agent'
  | 'Direct Website Inquiry'
  | 'FIT Referral'
  | 'WTM London Expo'
  | 'ITB Berlin Lead'
  | 'Repeat Client'
  | 'Hotel Concierge'
  | 'Corporate Partner';

/**
 * Standard international hotel board / meal plan designations:
 * - RO: Room Only (no meals included)
 * - BB: Bed & Breakfast (breakfast included)
 * - HB: Half Board (breakfast and dinner included)
 * - FB: Full Board (breakfast, lunch, and dinner included)
 * - AI: All Inclusive (all meals, snacks, and selected beverages)
 */
export type MealPlan = 
  | 'Room Only (RO)'
  | 'Bed & Breakfast (BB)'
  | 'Half Board (HB)'
  | 'Full Board (FB)'
  | 'All Inclusive (AI)';

/**
 * Standard room categories and inventory classification used across Sri Lankan resorts.
 */
export type RoomCategory = 
  | 'Standard Room'
  | 'Superior Room'
  | 'Deluxe Room'
  | 'Executive Suite'
  | 'Luxury Ocean Villa'
  | 'Family Suite'
  | 'Chalet / Bungalow'
  | 'Transport / Service';

/**
 * Represents a single line item within the Reservation Voucher & Invoice.
 * Each item corresponds to a hotel reservation stay, chauffeur vehicle service, or activity.
 */
export interface BillItem {
  id: string;              // Unique identifier (UUID or timestamp-based key)
  inquiryId: string;       // Foreign key referencing the parent Inquiry
  hotelName: string;       // Property / Resort name or designated service
  roomCategory: string;    // Room category (e.g. Deluxe Room, Villa, Suite)
  mealPlan: MealPlan;      // Selected meal plan (BB, HB, FB, etc.)
  nights: number;          // Number of nights for this stay
  rate: number;            // Tariff rate per room per night in Sri Lankan Rupees (LKR)
  quantity: number;        // Number of rooms or units booked
  subtotal: number;        // Computed item total: (nights * rate * quantity)
  notes?: string;          // Special remarks, booking references, or room preferences
}

/**
 * Primary lead and tour parameters captured when an inbound inquiry is received.
 */
export interface BusinessDetails {
  customerName: string;        // Lead guest / party name (e.g. "Lord & Lady Harrington")
  customerAgency: string;      // Overseas B2B travel agent / partner (e.g. "Abercrombie & Kent UK")
  receivedByUserId: string;    // Consultant ID who received and logged the inquiry
  receivedByUserName: string;  // Consultant display name
  contactEmail: string;        // Contact email for correspondence and quotes
  contactPhone: string;        // Contact phone number / WhatsApp
  destination: string;         // Tour route (e.g. Cultural Triangle, Kandy, Nuwara Eliya, Yala)
  arrivalDate: string;         // Date of arrival in Sri Lanka (YYYY-MM-DD)
  departureDate: string;       // Date of departure from Sri Lanka (YYYY-MM-DD)
  daysCount: number;           // Total days of itinerary
  nightsCount: number;         // Total nights of accommodation
  adultsCount: number;         // Number of adult guests (12+ years)
  childrenCount: number;       // Number of child guests (under 12)
  totalPax: number;            // Total passenger count (Adults + Children)
  nationality: string;         // Guest nationality / market segment
  businessSource: BusinessSource; // Inbound channel
  notes: string;               // Special tour requirements, VIP handling, guide languages
}

/**
 * Financial summary calculations for the Reservation Voucher & Invoice.
 */
export interface BillSummary {
  itemsSubtotal: number;       // Sum of all BillItem subtotals
  grossAmount: number;         // Gross invoice amount prior to discounts
  discountPercentage: number;  // Negotiated B2B agent discount percentage (0% - 50%)
  discountAmount: number;      // Calculated discount deduction in LKR
  taxTdlRate: number;          // Sri Lanka Tourism Development Levy (TDL) rate (typically 1%)
  taxTdlAmount: number;        // Calculated TDL tax amount in LKR
  netPayableAmount: number;    // Final payable amount: (Gross - Discount) + TDL Tax
}

/**
 * Comprehensive Business Inquiry record.
 * Maps directly to the SQLite `inquiries` database table and relations.
 */
export interface Inquiry {
  id: string;                  // Unique primary key in SQLite
  inquiryNumber: string;       // Formatted serial number (e.g. "BI-2026-0001")
  businessDetails: BusinessDetails; // Embedded client & tour metadata
  billItems: BillItem[];       // Relational array of hotel reservation items
  billSummary: BillSummary;    // Computed totals and tax breakdown
  status: InquiryStatus;       // 'DRAFT' or 'FINALIZED'
  
  // Stored PDF document representation in SQLite
  savedPdfBase64?: string;     // Base64-encoded PDF binary stored in database
  pdfGeneratedAt?: string;     // Timestamp when PDF document was compiled
  pdfFileName?: string;        // File name for PDF downloads

  // Audit and record tracking
  createdById: string;         // User ID who created the record
  createdByUserName: string;   // User name who created the record
  createdAt: string;           // ISO creation timestamp
  updatedAt: string;           // ISO last modified timestamp
  
  // Finalization Lock Metadata
  finalizedAt?: string;        // ISO timestamp when locked (immutable thereafter)
  finalizedById?: string;      // User ID who locked the voucher
  finalizedByUserName?: string;// User name who signed and locked the voucher
}

/**
 * Internal DMC staff member / consultant profile.
 */
export interface User {
  id: string;                  // Unique user ID
  name: string;                // Full name
  email: string;               // Company email address
  roleTitle: string;           // Title (e.g. "Senior Inbound Travel Consultant")
  department: string;          // Department (e.g. "European B2B Markets")
  avatarColor: string;         // Tailwind color class for user avatar
}

/**
 * Filter parameters applied to the inquiries dashboard table.
 */
export interface DashboardFilters {
  startDate: string;           // Filter arrival date from (YYYY-MM-DD)
  endDate: string;             // Filter arrival date to (YYYY-MM-DD)
}
