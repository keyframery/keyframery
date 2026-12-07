export const usersPath = "/team/users"
export const userPath = (id: string) => `${usersPath}/${encodeURIComponent(id)}`
