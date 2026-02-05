import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { getMenuCategories, getMenuItems, getMenuItemsByCategory, createFranchiseEnquiry, getFranchiseEnquiries, getGalleryImages, getApprovedReviews, createReview, getBusinessInfo, upsertBusinessInfo } from "./db";
import { notifyOwner } from "./_core/notification";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Menu procedures
  menu: router({
    getCategories: publicProcedure.query(async () => {
      return await getMenuCategories();
    }),

    getItems: publicProcedure.query(async () => {
      return await getMenuItems();
    }),

    getItemsByCategory: publicProcedure
      .input(z.object({ categoryId: z.number() }))
      .query(async ({ input }) => {
        return await getMenuItemsByCategory(input.categoryId);
      }),
  }),

  // Franchise enquiry procedures
  franchise: router({
    submitEnquiry: publicProcedure
      .input(z.object({
        name: z.string().min(2),
        email: z.string().email(),
        phone: z.string().min(10),
        location: z.string().min(3),
        investmentInterest: z.string().optional(),
        message: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        try {
          const enquiry = await createFranchiseEnquiry({
            name: input.name,
            email: input.email,
            phone: input.phone,
            location: input.location,
            investmentInterest: input.investmentInterest || null,
            message: input.message || null,
            status: "new",
          });

          // Send notification to owner
          await notifyOwner({
            title: "New Franchise Enquiry",
            content: `New franchise enquiry from ${input.name} (${input.email}, ${input.phone}) interested in ${input.location}. Investment interest: ${input.investmentInterest || "Not specified"}`,
          });

          return enquiry;
        } catch (error) {
          console.error("Error submitting franchise enquiry:", error);
          throw error;
        }
      }),

    getEnquiries: publicProcedure.query(async () => {
      return await getFranchiseEnquiries();
    }),
  }),

  // Gallery procedures
  gallery: router({
    getImages: publicProcedure.query(async () => {
      return await getGalleryImages();
    }),
  }),

  // Reviews procedures
  reviews: router({
    getApproved: publicProcedure.query(async () => {
      return await getApprovedReviews();
    }),

    submit: publicProcedure
      .input(z.object({
        name: z.string().min(2),
        email: z.string().email().optional(),
        rating: z.number().min(1).max(5),
        title: z.string().optional(),
        content: z.string().min(10),
      }))
      .mutation(async ({ input }) => {
        try {
          const review = await createReview({
            name: input.name,
            email: input.email || null,
            rating: input.rating,
            title: input.title || null,
            content: input.content,
            isApproved: false,
            source: "website",
          });

          return review;
        } catch (error) {
          console.error("Error submitting review:", error);
          throw error;
        }
      }),
  }),

  // Business info procedures
  business: router({
    getInfo: publicProcedure.query(async () => {
      return await getBusinessInfo();
    }),

    updateInfo: publicProcedure
      .input(z.object({
        businessName: z.string().optional(),
        address: z.string().optional(),
        phone: z.string().optional(),
        email: z.string().optional(),
        latitude: z.string().optional(),
        longitude: z.string().optional(),
        mondayHours: z.string().optional(),
        tuesdayHours: z.string().optional(),
        wednesdayHours: z.string().optional(),
        thursdayHours: z.string().optional(),
        fridayHours: z.string().optional(),
        saturdayHours: z.string().optional(),
        sundayHours: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        try {
          return await upsertBusinessInfo(input);
        } catch (error) {
          console.error("Error updating business info:", error);
          throw error;
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
