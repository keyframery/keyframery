"use client"

import { placeholder } from "./placeholder"

export const frontPagesRoutes = [
  placeholder("/front", "Larkspur", { layout: "bare" }),
  placeholder("/front/pricing", "Pricing", { layout: "bare" }),
  placeholder("/front/help-center", "Help center", { layout: "bare" }),
  placeholder("/front/help-center/:id", "Article", { layout: "bare" }),
  placeholder("/front/checkout", "Checkout", { layout: "bare" }),
]
