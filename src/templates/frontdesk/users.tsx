"use client"

import { placeholder, records } from "./placeholder"

export const usersRoutes = [
  placeholder("/team/users/new", "Create user", { permission: "team:write" }),
  placeholder("/team/users/:id/edit", "Edit user", { permission: "team:write" }),
  ...records("/team/users", "Users", "User", "team:read"),
]
