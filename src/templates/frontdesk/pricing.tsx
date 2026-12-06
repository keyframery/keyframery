"use client"

import { placeholder } from "./placeholder"

export const pricingRoutes = [
  placeholder("/pricing", "Pricing"),
  placeholder("/checkout", "Checkout", { permission: "billing:write" }),
]
