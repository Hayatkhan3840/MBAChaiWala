import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, menuCategories, menuItems, franchiseEnquiries, galleryImages, reviews, businessInfo, FranchiseEnquiry, MenuItem, MenuCategory, GalleryImage, Review, BusinessInfo } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Menu Categories
export async function getMenuCategories(): Promise<MenuCategory[]> {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select()
    .from(menuCategories)
    .orderBy(menuCategories.displayOrder);
  
  return result;
}

// Menu Items
export async function getMenuItems(): Promise<MenuItem[]> {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select()
    .from(menuItems)
    .where(eq(menuItems.isAvailable, true))
    .orderBy(menuItems.displayOrder);
  
  return result;
}

export async function getMenuItemsByCategory(categoryId: number): Promise<MenuItem[]> {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select()
    .from(menuItems)
    .where(eq(menuItems.categoryId, categoryId))
    .orderBy(menuItems.displayOrder);
  
  return result;
}

// Franchise Enquiries
export async function createFranchiseEnquiry(data: any): Promise<FranchiseEnquiry> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(franchiseEnquiries).values(data);
  const enquiry = await db
    .select()
    .from(franchiseEnquiries)
    .where(eq(franchiseEnquiries.id, result[0].insertId))
    .limit(1);
  
  return enquiry[0];
}

export async function getFranchiseEnquiries(): Promise<FranchiseEnquiry[]> {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select()
    .from(franchiseEnquiries)
    .orderBy(desc(franchiseEnquiries.createdAt));
  
  return result;
}

// Gallery Images
export async function getGalleryImages(): Promise<GalleryImage[]> {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select()
    .from(galleryImages)
    .orderBy(galleryImages.displayOrder);
  
  return result;
}

// Reviews
export async function getApprovedReviews(): Promise<Review[]> {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select()
    .from(reviews)
    .where(eq(reviews.isApproved, true))
    .orderBy(desc(reviews.createdAt));
  
  return result;
}

export async function createReview(data: any): Promise<Review> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(reviews).values(data);
  const review = await db
    .select()
    .from(reviews)
    .where(eq(reviews.id, result[0].insertId))
    .limit(1);
  
  return review[0];
}

// Business Info
export async function getBusinessInfo(): Promise<BusinessInfo | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(businessInfo).limit(1);
  
  return result.length > 0 ? result[0] : undefined;
}

export async function upsertBusinessInfo(data: any): Promise<BusinessInfo> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const existing = await getBusinessInfo();
  
  if (existing) {
    await db.update(businessInfo).set(data).where(eq(businessInfo.id, existing.id));
    return { ...existing, ...data };
  } else {
    const result = await db.insert(businessInfo).values(data);
    const info = await db
      .select()
      .from(businessInfo)
      .where(eq(businessInfo.id, result[0].insertId))
      .limit(1);
    
    return info[0];
  }
}
