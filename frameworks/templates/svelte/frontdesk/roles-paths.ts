export const rolesPath = "/team/roles"
export const rolesTitle = "Roles & permissions"
export const rolePath = (id: string) => `${rolesPath}/${encodeURIComponent(id)}`
