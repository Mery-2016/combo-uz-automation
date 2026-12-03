import {
  bigint,
  boolean,
  date,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const ADMIN_ROLES = ['owner', 'manager', 'client'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const CLIENT_LANGUAGES = ['ru', 'uz'] as const;
export type ClientLanguage = (typeof CLIENT_LANGUAGES)[number];

export const BOOKING_SOURCES = ['landing', 'telegram', 'manual'] as const;
export type BookingSource = (typeof BOOKING_SOURCES)[number];

export const PRODUCT_INTERESTS = [
  'combo',
  'tulle',
  'roller',
  'plisse',
  'double',
  'photoprint',
  'cassette',
  'mini',
  'horizontal',
  'vertical',
  'consultation',
] as const;
export type ProductInterest = (typeof PRODUCT_INTERESTS)[number];

export const MOUNT_TYPES = ['wall', 'ceiling', 'recess', 'sash'] as const;
export type MountType = (typeof MOUNT_TYPES)[number];

export const BOOKING_STATUSES = [
  'NEW',
  'CONFIRMED',
  'RESCHEDULED',
  'MEASURED',
  'IN_PRODUCTION',
  'READY',
  'INSTALLED',
  'CANCELED',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const PAYMENT_METHODS = ['cash', 'card', 'transfer', 'mixed'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ['unpaid', 'partial', 'paid'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const NOTIFICATION_CHANNELS = ['telegram_client', 'telegram_admin'] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const NOTIFICATION_EVENTS = [
  'CREATED',
  'TIME_CHANGED',
  'STATUS_CHANGED',
  'INFO_CHANGED',
  'CUSTOM_MESSAGE',
] as const;
export type NotificationEvent = (typeof NOTIFICATION_EVENTS)[number];

export const DELIVERY_STATUSES = ['SENT', 'FAILED', 'SKIPPED_NO_TG'] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const admins = pgTable('admins', {
  id: uuid('id').defaultRandom().primaryKey(),
  login: varchar('login', { length: 64 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: varchar('role', { length: 16 }).$type<AdminRole>().notNull().default('owner'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const clients = pgTable('clients', {
  id: uuid('id').defaultRandom().primaryKey(),
  fullName: varchar('full_name', { length: 120 }).notNull(),
  phone: varchar('phone', { length: 20 }).notNull().unique(),
  telegramId: bigint('telegram_id', { mode: 'number' }).unique(),
  telegramUsername: varchar('telegram_username', { length: 64 }),
  language: varchar('language', { length: 2 }).$type<ClientLanguage>().notNull().default('ru'),
  defaultDistrict: varchar('default_district', { length: 80 }),
  defaultAddress: text('default_address'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const slotRules = pgTable(
  'slot_rules',
  {
    id: serial('id').primaryKey(),
    dayOfWeek: smallint('day_of_week').notNull(),
    startTime: varchar('start_time', { length: 5 }).notNull(),
    endTime: varchar('end_time', { length: 5 }).notNull(),
    maxBookings: smallint('max_bookings').notNull().default(1),
    isActive: boolean('is_active').notNull().default(true),
  },
  (table) => [
    uniqueIndex('slot_rules_day_time_uidx').on(table.dayOfWeek, table.startTime, table.endTime),
  ]
);

export const slotOverrides = pgTable(
  'slot_overrides',
  {
    id: serial('id').primaryKey(),
    overrideDate: date('override_date').notNull(),
    timeSlot: varchar('time_slot', { length: 11 }),
    maxBookings: smallint('max_bookings').notNull().default(0),
    reason: varchar('reason', { length: 120 }),
  },
  (table) => [index('slot_overrides_date_idx').on(table.overrideDate)]
);

export const specialists = pgTable('specialists', {
  id: serial('id').primaryKey(),
  fullName: varchar('full_name', { length: 120 }).notNull(),
  roleTitleRu: varchar('role_title_ru', { length: 120 }).notNull(),
  roleTitleUz: varchar('role_title_uz', { length: 120 }).notNull(),
  specialty: varchar('specialty', { length: 64 }).notNull().default('all'),
  districts: text('districts').notNull().default('ALL'),
  experienceYears: smallint('experience_years').notNull().default(3),
  phone: varchar('phone', { length: 20 }),
  telegramId: bigint('telegram_id', { mode: 'number' }),
  bioRu: text('bio_ru'),
  bioUz: text('bio_uz'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const bookings = pgTable(
  'bookings',
  {
    id: serial('id').primaryKey(),
    clientId: uuid('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'cascade' }),
    specialistId: integer('specialist_id').references(() => specialists.id, {
      onDelete: 'set null',
    }),
    source: varchar('source', { length: 16 }).$type<BookingSource>().notNull().default('landing'),
    visitDate: date('visit_date').notNull(),
    timeSlot: varchar('time_slot', { length: 11 }).notNull(),
    district: varchar('district', { length: 80 }).notNull(),
    address: text('address').notNull(),
    geoLat: numeric('geo_lat', { precision: 9, scale: 6 }),
    geoLng: numeric('geo_lng', { precision: 9, scale: 6 }),
    productInterest: varchar('product_interest', { length: 32 })
      .$type<ProductInterest>()
      .notNull()
      .default('combo'),
    mountType: varchar('mount_type', { length: 16 }).$type<MountType>(),
    status: varchar('status', { length: 24 }).$type<BookingStatus>().notNull().default('NEW'),
    clientNote: text('client_note'),
    adminNote: text('admin_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('bookings_visit_date_slot_idx').on(table.visitDate, table.timeSlot),
    index('bookings_client_id_idx').on(table.clientId),
    index('bookings_specialist_id_idx').on(table.specialistId),
    index('bookings_status_idx').on(table.status),
  ]
);

export const ordersAccounting = pgTable('orders_accounting', {
  id: uuid('id').defaultRandom().primaryKey(),
  bookingId: integer('booking_id')
    .notNull()
    .unique()
    .references(() => bookings.id, { onDelete: 'cascade' }),
  windowsCount: integer('windows_count').notNull().default(0),
  totalAreaSqm: numeric('total_area_sqm', { precision: 8, scale: 2 }).notNull().default('0'),
  fabricCode: varchar('fabric_code', { length: 80 }),
  totalAmountUzs: bigint('total_amount_uzs', { mode: 'number' }).notNull().default(0),
  prepaymentUzs: bigint('prepayment_uzs', { mode: 'number' }).notNull().default(0),
  materialCostUzs: bigint('material_cost_uzs', { mode: 'number' }).notNull().default(0),
  paymentMethod: varchar('payment_method', { length: 16 })
    .$type<PaymentMethod>()
    .notNull()
    .default('cash'),
  paymentStatus: varchar('payment_status', { length: 16 })
    .$type<PaymentStatus>()
    .notNull()
    .default('unpaid'),
  closedAt: timestamp('closed_at', { withTimezone: true }),
});

export const notificationLogs = pgTable(
  'notification_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookingId: integer('booking_id')
      .notNull()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    clientId: uuid('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'cascade' }),
    channel: varchar('channel', { length: 20 }).$type<NotificationChannel>().notNull(),
    eventType: varchar('event_type', { length: 24 }).$type<NotificationEvent>().notNull(),
    payloadText: text('payload_text').notNull(),
    deliveryStatus: varchar('delivery_status', { length: 20 }).$type<DeliveryStatus>().notNull(),
    errorMessage: text('error_message'),
    sentAt: timestamp('sent_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('notification_logs_booking_id_idx').on(table.bookingId)]
);

export const catalogSystems = pgTable(
  'catalog_systems',
  {
    id: serial('id').primaryKey(),
    slug: varchar('slug', { length: 32 }).notNull().unique(),
    displayIndex: varchar('display_index', { length: 8 }).notNull().default('01'),
    sortOrder: smallint('sort_order').notNull().default(0),
    titleRu: varchar('title_ru', { length: 160 }).notNull(),
    titleUz: varchar('title_uz', { length: 160 }).notNull(),
    subtitleRu: text('subtitle_ru').notNull(),
    subtitleUz: text('subtitle_uz').notNull(),
    lightTransmission: varchar('light_transmission', { length: 64 }).notNull(),
    widthRange: varchar('width_range', { length: 64 }).notNull(),
    pricePerSqmUzs: integer('price_per_sqm_uzs').notNull().default(0),
    priceLabelRu: varchar('price_label_ru', { length: 80 }),
    priceLabelUz: varchar('price_label_uz', { length: 80 }),
    warrantyMonths: smallint('warranty_months').notNull().default(24),
    imageUrl: text('image_url').notNull(),
    specsRu: text('specs_ru').notNull().default('[]'),
    specsUz: text('specs_uz').notNull().default('[]'),
    isActive: boolean('is_active').notNull().default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('catalog_systems_sort_idx').on(table.sortOrder, table.id)]
);
