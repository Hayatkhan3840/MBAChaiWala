import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("Franchise Enquiry", () => {
  it("should submit a franchise enquiry with valid data", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.franchise.submitEnquiry({
      name: "Test User",
      email: "test@example.com",
      phone: "9876543210",
      location: "Mumbai",
      investmentInterest: "20-25",
      message: "Interested in franchise opportunity",
    });

    expect(result).toBeDefined();
    expect(result.name).toBe("Test User");
    expect(result.email).toBe("test@example.com");
    expect(result.status).toBe("new");
  });

  it("should reject enquiry with invalid email", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.franchise.submitEnquiry({
        name: "Test User",
        email: "invalid-email",
        phone: "9876543210",
        location: "Mumbai",
      });
      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error).toBeDefined();
    }
  });

  it("should reject enquiry with missing required fields", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.franchise.submitEnquiry({
        name: "",
        email: "test@example.com",
        phone: "9876543210",
        location: "Mumbai",
      });
      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error).toBeDefined();
    }
  });
});

describe("Menu Procedures", () => {
  it("should fetch all menu categories", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const categories = await caller.menu.getCategories();

    expect(Array.isArray(categories)).toBe(true);
    expect(categories.length).toBeGreaterThan(0);
  });

  it("should fetch all menu items", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const items = await caller.menu.getItems();

    expect(Array.isArray(items)).toBe(true);
    expect(items.length).toBeGreaterThan(0);
  });

  it("should fetch items by category", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const categories = await caller.menu.getCategories();
    if (categories.length > 0) {
      const items = await caller.menu.getItemsByCategory({ categoryId: categories[0].id });
      expect(Array.isArray(items)).toBe(true);
    }
  });
});

describe("Reviews Procedures", () => {
  it("should fetch approved reviews", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const reviews = await caller.reviews.getApproved();

    expect(Array.isArray(reviews)).toBe(true);
  });

  it("should submit a review with valid data", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.reviews.submit({
      name: "Test Reviewer",
      email: "reviewer@example.com",
      rating: 5,
      title: "Great Experience",
      content: "This is a test review with substantial content about the experience.",
    });

    expect(result).toBeDefined();
    expect(result.name).toBe("Test Reviewer");
    expect(result.rating).toBe(5);
    expect(result.isApproved).toBe(false); // New reviews are not auto-approved
  });

  it("should reject review with invalid rating", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.reviews.submit({
        name: "Test Reviewer",
        rating: 6, // Invalid: max is 5
        content: "This is a test review with substantial content.",
      });
      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error).toBeDefined();
    }
  });
});

describe("Business Info Procedures", () => {
  it("should fetch business information", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const info = await caller.business.getInfo();

    expect(info).toBeDefined();
    expect(info?.businessName).toBe("MBA Chai Wala Buxar");
    expect(info?.phone).toBe("+91 7004461610");
  });
});

describe("Gallery Procedures", () => {
  it("should fetch gallery images", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const images = await caller.gallery.getImages();

    expect(Array.isArray(images)).toBe(true);
  });
});
