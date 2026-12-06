"use client"

import { placeholder, records } from "./placeholder"

export const blogRoutes = [
  placeholder("/team/blog/new", "Create post", { permission: "blog:write" }),
  placeholder("/team/blog/:id/edit", "Edit post", { permission: "blog:write" }),
  ...records("/team/blog", "Blog", "Post", "blog:read"),
]
