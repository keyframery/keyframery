export { default as FileDialogs } from "./files/FileDialogs.vue"
export { default as FileMenu } from "./files/FileMenu.vue"
export { default as FilePreview } from "./files/FilePreview.vue"
export { default as NewFolderDialog } from "./files/NewFolderDialog.vue"
export { default as UploadDialog } from "./files/UploadDialog.vue"

export type FileOperation = "rename" | "move" | "share" | "delete"
