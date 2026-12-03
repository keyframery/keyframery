import type { App } from "../extras"

export const PERMISSIONS: Record<App["category"], string[]> = {
  Payments: ["Create payments at checkout", "Refund payments you refund here", "Read payouts for the dashboard"],
  Messages: ["Read and send messages for the Inbox", "Post alerts you choose"],
  Files: ["Read the folder you choose", "Attach files to products"],
  Reports: ["Write a copy of orders and stock", "Read nothing back"],
  "Sales channels": ["Read products, customers and orders once", "Nothing is changed in the other store"],
}
