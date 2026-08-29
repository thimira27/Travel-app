/**
 * ============================================================================
 * REFERENCE & MASTER DATA FOR SRI LANKAN INBOUND DMC OPERATIONS
 * ============================================================================
 * 
 * This module provides standard lookup lists, preset hotel inventory rates,
 * team consultant profiles, popular tourism itineraries, and nationality
 * classifications for the Sri Lankan inbound travel market.
 */

import { User, BusinessSource, MealPlan, RoomCategory } from '../types';

/**
 * Standard meal plans supported in DMC reservations and quotations.
 */
export const MEAL_PLANS: MealPlan[] = [
  'Bed & Breakfast (BB)',
  'Half Board (HB)',
  'Full Board (FB)',
  'All Inclusive (AI)',
  'Room Only (RO)',
];

/**
 * Standard room classification categories available across Sri Lankan hotels and resorts.
 */
export const ROOM_CATEGORIES: RoomCategory[] = [
  'Standard Room',
  'Superior Room',
  'Deluxe Room',
  'Executive Suite',
  'Luxury Ocean Villa',
  'Family Suite',
  'Chalet / Bungalow',
  'Transport / Service',
];

/**
 * Common inbound tour itineraries and popular tourist destinations in Sri Lanka.
 */
export const SRI_LANKAN_DESTINATIONS = [
  'Colombo & Negombo Coastal Gateway',
  'Cultural Triangle (Sigiriya, Dambulla, Polonnaruwa)',
  'Kandy Heritage & Knuckles Mountain Range',
  'Nuwara Eliya & Central Highlands (Tea Country)',
  'Ella Gap, Little Adam’s Peak & Demodara Nine Arch',
  'Yala National Park & Udawalawe Safari Belt',
  'Galle Fort, Unawatuna & Southern Riviera',
  'Mirissa, Weligama & Whale Watching Coast',
  'Bentota & Beruwala Golden Beaches',
  'Wilpattu National Park & Anuradhapura Ancient City',
  'Trincomalee, Nilaveli & Pigeon Island East Coast',
  'Pasikudah & Batticaloa Pristine Bays',
  'Jaffna Peninsula & Northern Cultural Trail',
  'Sinharaja UNESCO Rainforest Biosphere',
  'Grand Sri Lanka Round Tour (14 Days / 13 Nights)',
  'Classic Ceylon Heritage & Hill Country (8 Days / 7 Nights)',
  'Sri Lanka Wildlife Safari & Beach Escape (10 Days / 9 Nights)',
];

/**
 * Preset hotel and transport reservations with realistic 2026 DMC contracted rates.
 * Used for one-click quick addition of standard properties into reservation vouchers.
 */
export const PRESET_HOTEL_RESERVATIONS: Array<{
  hotelName: string;
  roomCategory: string;
  mealPlan: MealPlan;
  defaultRate: number; // Contracted nightly rate in LKR
  nights: number;      // Default recommended stay duration
  region: string;      // Geographic region in Sri Lanka
}> = [
  { hotelName: 'Heritance Kandalama - Dambulla', roomCategory: 'Superior Deluxe Room', mealPlan: 'Half Board (HB)', defaultRate: 85000, nights: 2, region: 'Cultural Triangle' },
  { hotelName: 'Aliya Resort & Spa - Sigiriya', roomCategory: 'Deluxe Room with Fortress View', mealPlan: 'Half Board (HB)', defaultRate: 65000, nights: 2, region: 'Cultural Triangle' },
  { hotelName: 'Earl’s Regency - Kandy', roomCategory: 'Premium Mountain View Room', mealPlan: 'Bed & Breakfast (BB)', defaultRate: 58000, nights: 2, region: 'Kandy' },
  { hotelName: 'Grand Hotel - Nuwara Eliya', roomCategory: 'Governor’s Wing Deluxe', mealPlan: 'Bed & Breakfast (BB)', defaultRate: 78000, nights: 1, region: 'Central Highlands' },
  { hotelName: 'Ceylon Tea Trails - Dunkeld', roomCategory: 'Luxury Master Suite', mealPlan: 'All Inclusive (AI)', defaultRate: 285000, nights: 2, region: 'Tea Country' },
  { hotelName: '98 Acres Resort & Spa - Ella', roomCategory: 'Executive Chalet Suite', mealPlan: 'Bed & Breakfast (BB)', defaultRate: 115000, nights: 2, region: 'Ella' },
  { hotelName: 'Cinnamon Wild - Yala', roomCategory: 'Jungle Chalet', mealPlan: 'Full Board (FB)', defaultRate: 120000, nights: 2, region: 'Yala' },
  { hotelName: 'Jetwing Lighthouse - Galle', roomCategory: 'Luxury Ocean Room', mealPlan: 'Bed & Breakfast (BB)', defaultRate: 92000, nights: 2, region: 'Southern Coast' },
  { hotelName: 'Amanwella - Tangalle', roomCategory: 'Ocean Pool Suite', mealPlan: 'Bed & Breakfast (BB)', defaultRate: 320000, nights: 2, region: 'Southern Coast' },
  { hotelName: 'The Kingsbury - Colombo', roomCategory: 'Executive Ocean View Room', mealPlan: 'Bed & Breakfast (BB)', defaultRate: 62000, nights: 1, region: 'Colombo' },
  { hotelName: 'Private AC Mini-Coach + Chauffeur Guide', roomCategory: 'Transport / Service', mealPlan: 'Room Only (RO)', defaultRate: 45000, nights: 7, region: 'Islandwide' },
  { hotelName: 'Yala Private 4x4 Jeep Safari + Tracker', roomCategory: 'Transport / Service', mealPlan: 'Room Only (RO)', defaultRate: 48000, nights: 1, region: 'Yala' },
];

/**
 * DMC team members and consultants for session authentication and assignment.
 */
export const DMC_USERS: User[] = [
  {
    id: 'usr_chaminda_01',
    name: 'Chaminda Jayawardena',
    email: 'chaminda.j@lankadmc.lk',
    roleTitle: 'Senior Inbound Travel Consultant',
    department: 'European B2B Markets',
    avatarColor: 'bg-emerald-600',
  },
  {
    id: 'usr_ananya_02',
    name: 'Ananya Perera',
    email: 'ananya.p@lankadmc.lk',
    roleTitle: 'Inbound Tour Executive',
    department: 'UK & Nordic FIT Division',
    avatarColor: 'bg-blue-600',
  },
  {
    id: 'usr_roshan_03',
    name: 'Roshan De Silva',
    email: 'roshan.d@lankadmc.lk',
    roleTitle: 'Manager - Tariffs & Contracting',
    department: 'Product & Contracting',
    avatarColor: 'bg-amber-600',
  },
  {
    id: 'usr_dilini_04',
    name: 'Dilini Fernando',
    email: 'dilini.f@lankadmc.lk',
    roleTitle: 'Operations & Quotation Specialist',
    department: 'Inbound Operations',
    avatarColor: 'bg-purple-600',
  },
];

/**
 * Lead source channels for categorizing inbound inquiries.
 */
export const BUSINESS_SOURCES: BusinessSource[] = [
  'B2B Partner Agent',
  'Direct Website Inquiry',
  'FIT Referral',
  'WTM London Expo',
  'ITB Berlin Lead',
  'Repeat Client',
  'Hotel Concierge',
  'Corporate Partner',
];

/**
 * Key target nationalities and tourist source markets for Sri Lankan inbound travel.
 */
export const NATIONALITIES = [
  'United Kingdom (British)',
  'Germany (German)',
  'Australia (Australian)',
  'France (French)',
  'United States (American)',
  'India (Indian)',
  'Netherlands (Dutch)',
  'Switzerland (Swiss)',
  'Canada (Canadian)',
  'Spain (Spanish)',
  'Italy (Italian)',
  'United Arab Emirates (UAE)',
  'Singapore (Singaporean)',
  'China (Chinese)',
  'Japan (Japanese)',
  'Sri Lankan Expatriate',
  'Other International',
];
