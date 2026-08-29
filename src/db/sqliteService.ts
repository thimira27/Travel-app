/**
 * ============================================================================
 * EMBEDDED SQLITE DATABASE SERVICE (SQL.JS WEBASSEMBLY ENGINE)
 * ============================================================================
 * 
 * This service implements a complete relational SQLite database running directly
 * in the browser via WebAssembly (sql.js).
 * 
 * Key Architectural Highlights:
 * 1. Persistent Storage: The SQLite database binary is exported to Uint8Array 
 *    and saved into localStorage as a base64 string on every write transaction.
 * 2. Strict Relational Schema:
 *    - `users`: DMC staff and consultants.
 *    - `inquiries`: Business inquiry master records and billing headers.
 *    - `bill_items`: Itemized hotel reservations linked via foreign key with ON DELETE CASCADE.
 * 3. Business Rule & Lock Enforcement:
 *    - Inquiries marked as 'FINALIZED' cannot be edited, modified, or deleted by any user.
 *    - Sequential formatted numbering: `BI-YYYY-NNNN` (e.g. BI-2026-0001).
 *    - Direct binary export allowing users to backup `.sqlite` files.
 *    - Raw SQL execution console for database exploration and queries.
 */

import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import { Inquiry, BillItem, User } from '../types';
import { calculateBillSummary } from '../utils/currency';
import { DMC_USERS } from '../utils/sampleData';

/** Key used in localStorage to persist the SQLite binary database */
const LOCAL_STORAGE_DB_KEY = 'lankadmc_sqlite_db_v3';

class SqliteService {
  private db: Database | null = null;
  private SQL: SqlJsStatic | null = null;
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;

  /**
   * Initializes the WebAssembly SQLite instance, creates or restores the schema,
   * and loads any existing binary database state from localStorage.
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        // Load WebAssembly binary from official CDN
        this.SQL = await initSqlJs({
          locateFile: (file) => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.12.0/${file}`,
        });

        // Check if an existing SQLite binary is saved in localStorage
        const savedBinaryStr = localStorage.getItem(LOCAL_STORAGE_DB_KEY);
        if (savedBinaryStr) {
          try {
            const binary = this.base64ToUint8Array(savedBinaryStr);
            this.db = new this.SQL.Database(binary);
            this.ensureSchema();
          } catch (e) {
            console.warn('Failed to load saved SQLite binary, initializing new DB', e);
            this.db = new this.SQL.Database();
            this.createSchemaAndSeed();
          }
        } else {
          // Fresh database instantiation with sample records
          this.db = new this.SQL.Database();
          this.createSchemaAndSeed();
        }

        this.isInitialized = true;
      } catch (err) {
        console.error('Failed to initialize SQLite via WebAssembly, initializing fallback database', err);
        if (this.SQL) {
          this.db = new this.SQL.Database();
          this.createSchemaAndSeed();
          this.isInitialized = true;
        }
      }
    })();

    return this.initPromise;
  }

  /**
   * Exports the current in-memory SQLite database state as binary and saves it to localStorage.
   */
  private saveToStorage(): void {
    if (!this.db) return;
    try {
      const data = this.db.export();
      const base64 = this.uint8ArrayToBase64(data);
      localStorage.setItem(LOCAL_STORAGE_DB_KEY, base64);
    } catch (e) {
      console.error('Failed to persist SQLite DB to localStorage', e);
    }
  }

  /**
   * Converts a Uint8Array binary array into a Base64-encoded string.
   */
  private uint8ArrayToBase64(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  /**
   * Converts a Base64-encoded string back into a Uint8Array binary array.
   */
  private base64ToUint8Array(base64: string): Uint8Array {
    const binary = window.atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Ensures all tables and indexes exist in the SQLite database schema.
   */
  private ensureSchema(): void {
    if (!this.db) return;
    this.db.run(`
      -- Users Table (DMC Consultants & Officers)
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        role_title TEXT NOT NULL,
        department TEXT NOT NULL,
        avatar_color TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      -- Master Inquiries Table
      CREATE TABLE IF NOT EXISTS inquiries (
        id TEXT PRIMARY KEY,
        inquiry_number TEXT UNIQUE NOT NULL,
        customer_name TEXT NOT NULL,
        customer_agency TEXT,
        received_by_user_id TEXT NOT NULL,
        received_by_user_name TEXT NOT NULL,
        contact_email TEXT,
        contact_phone TEXT,
        destination TEXT NOT NULL,
        arrival_date TEXT NOT NULL,
        departure_date TEXT NOT NULL,
        days_count INTEGER NOT NULL,
        nights_count INTEGER NOT NULL,
        adults_count INTEGER NOT NULL,
        children_count INTEGER NOT NULL,
        total_pax INTEGER NOT NULL,
        nationality TEXT NOT NULL,
        business_source TEXT NOT NULL,
        notes TEXT,
        status TEXT NOT NULL CHECK(status IN ('DRAFT', 'FINALIZED')),
        gross_amount REAL DEFAULT 0,
        discount_percentage REAL DEFAULT 0,
        discount_amount REAL DEFAULT 0,
        tax_tdl_rate REAL DEFAULT 1,
        tax_tdl_amount REAL DEFAULT 0,
        net_payable_amount REAL DEFAULT 0,
        saved_pdf_base64 TEXT,
        pdf_generated_at TEXT,
        pdf_file_name TEXT,
        created_by_id TEXT NOT NULL,
        created_by_user_name TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        finalized_at TEXT,
        finalized_by_id TEXT,
        finalized_by_user_name TEXT
      );

      -- Reservation Line Items Table (Relational Child of Inquiries)
      CREATE TABLE IF NOT EXISTS bill_items (
        id TEXT PRIMARY KEY,
        inquiry_id TEXT NOT NULL,
        hotel_name TEXT NOT NULL,
        room_category TEXT NOT NULL,
        meal_plan TEXT NOT NULL,
        nights REAL NOT NULL,
        rate REAL NOT NULL,
        quantity REAL NOT NULL,
        subtotal REAL NOT NULL,
        notes TEXT,
        FOREIGN KEY (inquiry_id) REFERENCES inquiries(id) ON DELETE CASCADE
      );

      -- Performance Indexes
      CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries(status);
      CREATE INDEX IF NOT EXISTS idx_inquiries_created_by ON inquiries(created_by_id);
      CREATE INDEX IF NOT EXISTS idx_bill_items_inquiry ON bill_items(inquiry_id);
    `);
  }

  /**
   * Bootstraps the database schema and seeds initial realistic DMC inquiry records.
   */
  private createSchemaAndSeed(): void {
    if (!this.db) return;
    this.ensureSchema();

    // Insert Default Team Users
    for (const u of DMC_USERS) {
      this.db.run(
        `INSERT OR REPLACE INTO users (id, name, email, role_title, department, avatar_color, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [u.id, u.name, u.email, u.roleTitle, u.department, u.avatarColor, new Date().toISOString()]
      );
    }

    // Seed Sample Realistic Inquiries
    this.seedRealisticInquiries();
    this.saveToStorage();
  }

  /**
   * Seeds initial realistic sample records representing Sri Lankan tour inquiries.
   */
  private seedRealisticInquiries(): void {
    if (!this.db) return;

    // ------------------------------------------------------------------------
    // Inquiry 1: Finalized Luxury Ceylon Round Tour (14 Days / 13 Nights)
    // ------------------------------------------------------------------------
    const inq1Id = 'inq_ceylon_001';
    const inq1Items: BillItem[] = [
      {
        id: 'bi_001',
        inquiryId: inq1Id,
        hotelName: 'Heritance Kandalama - Dambulla',
        roomCategory: 'Superior Deluxe Room',
        mealPlan: 'Half Board (HB)',
        nights: 2,
        rate: 85000,
        quantity: 2,
        subtotal: 340000,
        notes: 'Geoffrey Bawa lake facing wing with balcony',
      },
      {
        id: 'bi_002',
        inquiryId: inq1Id,
        hotelName: 'Earl’s Regency - Kandy',
        roomCategory: 'Premium Mountain View Room',
        mealPlan: 'Bed & Breakfast (BB)',
        nights: 2,
        rate: 58000,
        quantity: 2,
        subtotal: 232000,
        notes: 'Kandy cultural temple visit included',
      },
      {
        id: 'bi_003',
        inquiryId: inq1Id,
        hotelName: 'Ceylon Tea Trails - Dunkeld',
        roomCategory: 'Luxury Master Suite',
        mealPlan: 'All Inclusive (AI)',
        nights: 2,
        rate: 285000,
        quantity: 1,
        subtotal: 570000,
        notes: 'Relais & Châteaux colonial tea planter bungalow',
      },
      {
        id: 'bi_004',
        inquiryId: inq1Id,
        hotelName: 'Jetwing Lighthouse - Galle',
        roomCategory: 'Luxury Ocean Room',
        mealPlan: 'Bed & Breakfast (BB)',
        nights: 2,
        rate: 92000,
        quantity: 2,
        subtotal: 368000,
        notes: 'Ocean front sunset terrace rooms',
      },
    ];

    const inq1Summary = calculateBillSummary(inq1Items, 5, 1);

    const inq1: Inquiry = {
      id: inq1Id,
      inquiryNumber: 'BI-2026-0001',
      businessDetails: {
        customerName: 'Lord & Lady Harrington',
        customerAgency: 'Abercrombie & Kent London',
        receivedByUserId: 'usr_chaminda_01',
        receivedByUserName: 'Chaminda Jayawardena',
        contactEmail: 'harrington.booking@ak-travel.co.uk',
        contactPhone: '+44 20 7559 8700',
        destination: 'Grand Sri Lanka Round Tour (14 Days / 13 Nights)',
        arrivalDate: '2026-09-15',
        departureDate: '2026-09-28',
        daysCount: 14,
        nightsCount: 13,
        adultsCount: 2,
        childrenCount: 0,
        totalPax: 2,
        nationality: 'United Kingdom (British)',
        businessSource: 'B2B Partner Agent',
        notes: 'VIP Anniversary tour. Candle-lit dinner and special amenities arranged.',
      },
      billItems: inq1Items,
      billSummary: inq1Summary,
      status: 'FINALIZED',
      createdById: 'usr_chaminda_01',
      createdByUserName: 'Chaminda Jayawardena',
      createdAt: '2026-08-10T09:30:00.000Z',
      updatedAt: '2026-08-14T16:45:00.000Z',
      finalizedAt: '2026-08-14T16:45:00.000Z',
      finalizedById: 'usr_chaminda_01',
      finalizedByUserName: 'Chaminda Jayawardena',
    };

    this.insertInquiryDirect(inq1);

    // ------------------------------------------------------------------------
    // Inquiry 2: Active Draft Inquiry (German Family)
    // ------------------------------------------------------------------------
    const inq2Id = 'inq_ceylon_002';
    const inq2Items: BillItem[] = [
      {
        id: 'bi_005',
        inquiryId: inq2Id,
        hotelName: 'Aliya Resort & Spa - Sigiriya',
        roomCategory: 'Deluxe Room with Fortress View',
        mealPlan: 'Half Board (HB)',
        nights: 3,
        rate: 65000,
        quantity: 2,
        subtotal: 390000,
        notes: 'Interconnecting rooms for family with teenagers',
      },
      {
        id: 'bi_006',
        inquiryId: inq2Id,
        hotelName: 'Cinnamon Wild - Yala',
        roomCategory: 'Jungle Chalet',
        mealPlan: 'Full Board (FB)',
        nights: 2,
        rate: 120000,
        quantity: 2,
        subtotal: 480000,
        notes: 'Morning safari game drives requested',
      },
      {
        id: 'bi_007',
        inquiryId: inq2Id,
        hotelName: 'Private AC Mini-Coach + Chauffeur Guide',
        roomCategory: 'Transport / Service',
        mealPlan: 'Room Only (RO)',
        nights: 8,
        rate: 45000,
        quantity: 1,
        subtotal: 360000,
        notes: 'German speaking licensed chauffeur guide',
      },
    ];

    const inq2Summary = calculateBillSummary(inq2Items, 0, 1);

    const inq2: Inquiry = {
      id: inq2Id,
      inquiryNumber: 'BI-2026-0002',
      businessDetails: {
        customerName: 'Dr. Klaus & Sabine Weber Family',
        customerAgency: 'DER Touristik Frankfurt',
        receivedByUserId: 'usr_ananya_02',
        receivedByUserName: 'Ananya Perera',
        contactEmail: 'weber.group@dertouristik.de',
        contactPhone: '+49 69 9588 00',
        destination: 'Classic Ceylon Heritage & Hill Country (8 Days / 7 Nights)',
        arrivalDate: '2026-10-05',
        departureDate: '2026-10-13',
        daysCount: 8,
        nightsCount: 7,
        adultsCount: 2,
        childrenCount: 2,
        totalPax: 4,
        nationality: 'Germany (German)',
        businessSource: 'B2B Partner Agent',
        notes: 'Family of 4 with 2 children. Seeking relaxing safari & coastal stays.',
      },
      billItems: inq2Items,
      billSummary: inq2Summary,
      status: 'DRAFT',
      createdById: 'usr_ananya_02',
      createdByUserName: 'Ananya Perera',
      createdAt: '2026-08-20T11:15:00.000Z',
      updatedAt: '2026-08-22T14:20:00.000Z',
    };

    this.insertInquiryDirect(inq2);

    // ------------------------------------------------------------------------
    // Inquiry 3: Australian FIT Wildlife Safari
    // ------------------------------------------------------------------------
    const inq3Id = 'inq_ceylon_003';
    const inq3Items: BillItem[] = [
      {
        id: 'bi_008',
        inquiryId: inq3Id,
        hotelName: '98 Acres Resort & Spa - Ella',
        roomCategory: 'Executive Chalet Suite',
        mealPlan: 'Bed & Breakfast (BB)',
        nights: 3,
        rate: 115000,
        quantity: 1,
        subtotal: 345000,
        notes: 'Balcony with panoramic Ella Gap views',
      },
      {
        id: 'bi_009',
        inquiryId: inq3Id,
        hotelName: 'Amanwella - Tangalle',
        roomCategory: 'Ocean Pool Suite',
        mealPlan: 'Bed & Breakfast (BB)',
        nights: 4,
        rate: 320000,
        quantity: 1,
        subtotal: 1280000,
        notes: 'Private plunge pool suite',
      },
    ];

    const inq3Summary = calculateBillSummary(inq3Items, 2, 1);

    const inq3: Inquiry = {
      id: inq3Id,
      inquiryNumber: 'BI-2026-0003',
      businessDetails: {
        customerName: 'Marcus & Jessica Sterling',
        customerAgency: 'Flight Centre Sydney',
        receivedByUserId: 'usr_roshan_03',
        receivedByUserName: 'Roshan De Silva',
        contactEmail: 'sterling.fit@flightcentre.com.au',
        contactPhone: '+61 2 9200 4500',
        destination: 'Sri Lanka Wildlife Safari & Beach Escape (10 Days / 9 Nights)',
        arrivalDate: '2026-11-02',
        departureDate: '2026-11-12',
        daysCount: 10,
        nightsCount: 9,
        adultsCount: 2,
        childrenCount: 0,
        totalPax: 2,
        nationality: 'Australia (Australian)',
        businessSource: 'FIT Referral',
        notes: 'VIP honeymooners requiring premium chauffeur logistics.',
      },
      billItems: inq3Items,
      billSummary: inq3Summary,
      status: 'DRAFT',
      createdById: 'usr_roshan_03',
      createdByUserName: 'Roshan De Silva',
      createdAt: '2026-08-25T08:45:00.000Z',
      updatedAt: '2026-08-26T10:30:00.000Z',
    };

    this.insertInquiryDirect(inq3);
  }

  /**
   * Internal helper to insert or replace an Inquiry and its BillItems within SQLite.
   */
  private insertInquiryDirect(inquiry: Inquiry): void {
    if (!this.db) return;
    const bd = inquiry.businessDetails;
    const sm = inquiry.billSummary;

    this.db.run(
      `INSERT OR REPLACE INTO inquiries (
        id, inquiry_number, customer_name, customer_agency, received_by_user_id, received_by_user_name,
        contact_email, contact_phone, destination, arrival_date, departure_date, days_count, nights_count,
        adults_count, children_count, total_pax, nationality, business_source, notes, status,
        gross_amount, discount_percentage, discount_amount, tax_tdl_rate, tax_tdl_amount, net_payable_amount,
        saved_pdf_base64, pdf_generated_at, pdf_file_name,
        created_by_id, created_by_user_name, created_at, updated_at,
        finalized_at, finalized_by_id, finalized_by_user_name
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        inquiry.id,
        inquiry.inquiryNumber,
        bd.customerName,
        bd.customerAgency,
        bd.receivedByUserId,
        bd.receivedByUserName,
        bd.contactEmail,
        bd.contactPhone,
        bd.destination,
        bd.arrivalDate,
        bd.departureDate,
        bd.daysCount,
        bd.nightsCount,
        bd.adultsCount,
        bd.childrenCount,
        bd.totalPax,
        bd.nationality,
        bd.businessSource,
        bd.notes,
        inquiry.status,
        sm.grossAmount,
        sm.discountPercentage,
        sm.discountAmount,
        sm.taxTdlRate,
        sm.taxTdlAmount,
        sm.netPayableAmount,
        inquiry.savedPdfBase64 || null,
        inquiry.pdfGeneratedAt || null,
        inquiry.pdfFileName || null,
        inquiry.createdById,
        inquiry.createdByUserName,
        inquiry.createdAt,
        inquiry.updatedAt,
        inquiry.finalizedAt || null,
        inquiry.finalizedById || null,
        inquiry.finalizedByUserName || null,
      ]
    );

    // Delete and re-insert bill items to maintain relational integrity
    this.db.run(`DELETE FROM bill_items WHERE inquiry_id = ?`, [inquiry.id]);

    for (const item of inquiry.billItems) {
      this.db.run(
        `INSERT INTO bill_items (
          id, inquiry_id, hotel_name, room_category, meal_plan, nights, rate, quantity, subtotal, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          inquiry.id,
          item.hotelName,
          item.roomCategory,
          item.mealPlan,
          item.nights,
          item.rate,
          item.quantity,
          item.subtotal,
          item.notes || null,
        ]
      );
    }
  }

  // ==========================================================================
  // PUBLIC CRUD METHODS FOR REACT APPLICATION
  // ==========================================================================

  /**
   * Retrieves all Inquiries from the database ordered by creation date descending.
   */
  public async getAllInquiries(): Promise<Inquiry[]> {
    await this.initialize();
    if (!this.db) return [];

    const stmt = this.db.prepare(`SELECT * FROM inquiries ORDER BY created_at DESC`);
    const results: Inquiry[] = [];

    while (stmt.step()) {
      const row = stmt.getAsObject() as any;
      const items = this.getBillItemsForInquiry(row.id);
      
      const inq: Inquiry = {
        id: row.id,
        inquiryNumber: row.inquiry_number,
        businessDetails: {
          customerName: row.customer_name,
          customerAgency: row.customer_agency || '',
          receivedByUserId: row.received_by_user_id,
          receivedByUserName: row.received_by_user_name,
          contactEmail: row.contact_email || '',
          contactPhone: row.contact_phone || '',
          destination: row.destination,
          arrivalDate: row.arrival_date,
          departureDate: row.departure_date,
          daysCount: row.days_count,
          nightsCount: row.nights_count,
          adultsCount: row.adults_count,
          childrenCount: row.children_count,
          totalPax: row.total_pax,
          nationality: row.nationality,
          businessSource: row.business_source,
          notes: row.notes || '',
        },
        billItems: items,
        billSummary: {
          itemsSubtotal: items.reduce((sum, it) => sum + (it.subtotal || (it.rate * it.nights * it.quantity)), 0),
          grossAmount: row.gross_amount,
          discountPercentage: row.discount_percentage,
          discountAmount: row.discount_amount,
          taxTdlRate: row.tax_tdl_rate,
          taxTdlAmount: row.tax_tdl_amount,
          netPayableAmount: row.net_payable_amount,
        },
        status: row.status as any,
        savedPdfBase64: row.saved_pdf_base64 || undefined,
        pdfGeneratedAt: row.pdf_generated_at || undefined,
        pdfFileName: row.pdf_file_name || undefined,
        createdById: row.created_by_id,
        createdByUserName: row.created_by_user_name,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        finalizedAt: row.finalized_at || undefined,
        finalizedById: row.finalized_by_id || undefined,
        finalizedByUserName: row.finalized_by_user_name || undefined,
      };

      results.push(inq);
    }
    stmt.free();
    return results;
  }

  /**
   * Retrieves all BillItems belonging to a specific Inquiry ID.
   */
  public getBillItemsForInquiry(inquiryId: string): BillItem[] {
    if (!this.db) return [];
    const stmt = this.db.prepare(`SELECT * FROM bill_items WHERE inquiry_id = ? ORDER BY id ASC`);
    stmt.bind([inquiryId]);
    const items: BillItem[] = [];

    while (stmt.step()) {
      const row = stmt.getAsObject() as any;
      items.push({
        id: row.id,
        inquiryId: row.inquiry_id,
        hotelName: row.hotel_name || '',
        roomCategory: row.room_category || 'Standard Room',
        mealPlan: row.meal_plan || 'Bed & Breakfast (BB)',
        nights: Number(row.nights) || 1,
        rate: Number(row.rate) || 0,
        quantity: Number(row.quantity) || 1,
        subtotal: Number(row.subtotal) || ((Number(row.rate) || 0) * (Number(row.nights) || 1) * (Number(row.quantity) || 1)),
        notes: row.notes || undefined,
      });
    }
    stmt.free();
    return items;
  }

  /**
   * Retrieves a single Inquiry by ID.
   */
  public async getInquiryById(id: string): Promise<Inquiry | null> {
    await this.initialize();
    if (!this.db) return null;

    const stmt = this.db.prepare(`SELECT * FROM inquiries WHERE id = ? LIMIT 1`);
    stmt.bind([id]);

    if (!stmt.step()) {
      stmt.free();
      return null;
    }

    const row = stmt.getAsObject() as any;
    stmt.free();

    const items = this.getBillItemsForInquiry(row.id);
    return {
      id: row.id,
      inquiryNumber: row.inquiry_number,
      businessDetails: {
        customerName: row.customer_name,
        customerAgency: row.customer_agency || '',
        receivedByUserId: row.received_by_user_id,
        receivedByUserName: row.received_by_user_name,
        contactEmail: row.contact_email || '',
        contactPhone: row.contact_phone || '',
        destination: row.destination,
        arrivalDate: row.arrival_date,
        departureDate: row.departure_date,
        daysCount: row.days_count,
        nightsCount: row.nights_count,
        adultsCount: row.adults_count,
        childrenCount: row.children_count,
        totalPax: row.total_pax,
        nationality: row.nationality,
        businessSource: row.business_source,
        notes: row.notes || '',
      },
      billItems: items,
      billSummary: {
        itemsSubtotal: items.reduce((sum, it) => sum + (it.subtotal || (it.rate * it.nights * it.quantity)), 0),
        grossAmount: row.gross_amount,
        discountPercentage: row.discount_percentage,
        discountAmount: row.discount_amount,
        taxTdlRate: row.tax_tdl_rate,
        taxTdlAmount: row.tax_tdl_amount,
        netPayableAmount: row.net_payable_amount,
      },
      status: row.status as any,
      savedPdfBase64: row.saved_pdf_base64 || undefined,
      pdfGeneratedAt: row.pdf_generated_at || undefined,
      pdfFileName: row.pdf_file_name || undefined,
      createdById: row.created_by_id,
      createdByUserName: row.created_by_user_name,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      finalizedAt: row.finalized_at || undefined,
      finalizedById: row.finalized_by_id || undefined,
      finalizedByUserName: row.finalized_by_user_name || undefined,
    };
  }

  /**
   * Generates the next sequential formatted inquiry number: `BI-YYYY-NNNN`.
   */
  public async generateNextInquiryNumber(): Promise<string> {
    await this.initialize();
    if (!this.db) return `BI-2026-0001`;

    const year = new Date().getFullYear();
    const prefix = `BI-${year}-`;
    const stmt = this.db.prepare(`SELECT inquiry_number FROM inquiries WHERE inquiry_number LIKE ? ORDER BY inquiry_number DESC LIMIT 1`);
    stmt.bind([`${prefix}%`]);

    let nextNum = 1;
    if (stmt.step()) {
      const row = stmt.getAsObject() as any;
      const existing = row.inquiry_number as string;
      const numPart = existing.replace(prefix, '');
      const parsed = parseInt(numPart, 10);
      if (!isNaN(parsed)) {
        nextNum = parsed + 1;
      }
    }
    stmt.free();

    return `${prefix}${String(nextNum).padStart(4, '0')}`;
  }

  /**
   * Saves or updates a Draft Inquiry.
   * Throws an error if attempting to modify a FINALIZED record.
   */
  public async saveInquiry(inquiry: Inquiry, currentUser: User, isNew: boolean): Promise<Inquiry> {
    await this.initialize();
    if (!this.db) throw new Error('Database not initialized');

    // Lock guard: Prevent modifying finalized inquiries
    if (!isNew) {
      const existing = await this.getInquiryById(inquiry.id);
      if (existing && existing.status === 'FINALIZED') {
        throw new Error('This inquiry is FINALIZED and permanently LOCKED. It cannot be edited or modified.');
      }
    }

    const now = new Date().toISOString();
    inquiry.updatedAt = now;
    if (isNew) {
      inquiry.createdAt = now;
      inquiry.createdById = currentUser.id;
      inquiry.createdByUserName = currentUser.name;
    }

    this.insertInquiryDirect(inquiry);
    this.saveToStorage();
    return inquiry;
  }

  /**
   * Transitions an Inquiry to FINALIZED status and signs it with the current user's timestamp.
   * Once finalized, the inquiry is permanently locked and immutable.
   */
  public async finalizeInquiry(inquiryId: string, currentUser: User): Promise<Inquiry> {
    await this.initialize();
    if (!this.db) throw new Error('Database not initialized');

    const inq = await this.getInquiryById(inquiryId);
    if (!inq) throw new Error('Inquiry not found');
    if (inq.status === 'FINALIZED') {
      throw new Error('Inquiry is already finalized and permanently locked');
    }

    const now = new Date().toISOString();
    inq.status = 'FINALIZED';
    inq.finalizedAt = now;
    inq.finalizedById = currentUser.id;
    inq.finalizedByUserName = currentUser.name;
    inq.updatedAt = now;

    this.insertInquiryDirect(inq);
    this.saveToStorage();
    return inq;
  }

  /**
   * Saves a base64-encoded PDF document directly into the Inquiry's SQLite record.
   */
  public async saveInquiryPdf(inquiryId: string, pdfBase64: string, fileName: string, _currentUser: User): Promise<void> {
    await this.initialize();
    if (!this.db) return;

    const now = new Date().toISOString();
    this.db.run(
      `UPDATE inquiries SET saved_pdf_base64 = ?, pdf_generated_at = ?, pdf_file_name = ?, updated_at = ? WHERE id = ?`,
      [pdfBase64, now, fileName, now, inquiryId]
    );

    this.saveToStorage();
  }

  /**
   * Deletes a DRAFT inquiry and its relational bill items.
   * Throws an error if attempting to delete a FINALIZED record.
   */
  public async deleteDraftInquiry(inquiryId: string, _currentUser: User): Promise<void> {
    await this.initialize();
    if (!this.db) throw new Error('Database not initialized');

    const inq = await this.getInquiryById(inquiryId);
    if (!inq) throw new Error('Inquiry not found');
    if (inq.status === 'FINALIZED') {
      throw new Error('Permanent lock violation: FINALIZED inquiries cannot be deleted by anyone.');
    }

    this.db.run(`DELETE FROM bill_items WHERE inquiry_id = ?`, [inquiryId]);
    this.db.run(`DELETE FROM inquiries WHERE id = ?`, [inquiryId]);
    
    this.saveToStorage();
  }

  /**
   * Exports the raw SQLite binary database representation for backup download.
   */
  public async exportSqliteBinary(): Promise<Uint8Array> {
    await this.initialize();
    if (!this.db) throw new Error('Database not initialized');
    return this.db.export();
  }

  /**
   * Executes a raw SQL query string against the SQLite engine and returns result sets.
   */
  public async executeRawQuery(sql: string): Promise<{ columns: string[]; values: any[][] }[]> {
    await this.initialize();
    if (!this.db) return [];
    try {
      const res = this.db.exec(sql);
      this.saveToStorage();
      return res;
    } catch (e: any) {
      throw new Error(e.message || 'SQL Execution error');
    }
  }

  /**
   * Resets the SQLite database to factory default sample records and clears localStorage.
   */
  public async resetToDefaults(): Promise<void> {
    await this.initialize();
    if (!this.SQL) return;
    localStorage.removeItem(LOCAL_STORAGE_DB_KEY);
    this.db = new this.SQL.Database();
    this.createSchemaAndSeed();
  }
}

/** Global singleton instance of the SQLite Database Service */
export const sqliteService = new SqliteService();
