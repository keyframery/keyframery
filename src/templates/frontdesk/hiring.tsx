"use client"

import { placeholder, records } from "./placeholder"

export const hiringRoutes = [
  placeholder("/team/hiring/new", "Create job", { permission: "hiring:write" }),
  placeholder("/team/hiring/:id/edit", "Edit job", { permission: "hiring:write" }),
  placeholder("/team/hiring/candidates/:id", "Candidate", { permission: "hiring:read" }),
  ...records("/team/hiring", "Hiring", "Job", "hiring:read"),
]
