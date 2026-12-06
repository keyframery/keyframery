"use client"

import { placeholder } from "./placeholder"

export const profilesRoutes = [
  placeholder("/profiles/user", "User profile", { permission: "team:read" }),
  placeholder("/profiles/user/:id", "User profile", { permission: "team:read" }),
  placeholder("/profiles/company", "Company profile", { permission: "crm:read" }),
  placeholder("/profiles/company/:id", "Company profile", { permission: "crm:read" }),
  placeholder("/profiles/team", "Team profile", { permission: "team:read" }),
]
