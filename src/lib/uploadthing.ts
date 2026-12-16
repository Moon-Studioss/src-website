import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { requireAdmin } from "@/lib/auth";
import { stampFile } from "@/lib/upload-sign";

const f = createUploadthing();

const adminOnly = async () => {
  try {
    await requireAdmin();
  } catch {
    throw new UploadThingError("Log in to the admin panel to upload photos");
  }
  return {};
};
const onePhoto = { maxFileSize: "2MB", maxFileCount: 1 } as const; // same limit as PHOTO_MAX_MB in lib/projects.ts

export const uploadRouter = {
  // Photo of a project on the home page: admin only
  projectPhoto: f({ "image/jpeg": onePhoto, "image/png": onePhoto, "image/webp": onePhoto })
    .middleware(adminOnly)
    .onUploadComplete(() => {}),

  // Store photos (products and category tiles): admin only
  productImages: f({ image: { maxFileSize: "4MB", maxFileCount: 5 } })
    .middleware(adminOnly)
    .onUploadComplete(async ({ file }) => ({ url: file.ufsUrl })),

  // Accepts 1 file only, max 16MB (PPTs are big)
  projectFiles: f({
    pdf:   { maxFileSize: "16MB", maxFileCount: 1 }, // same cap as pickFile in SubmitForm.tsx
    blob:  { maxFileSize: "16MB", maxFileCount: 1 }, // DOC, PPT
    image: { maxFileSize: "16MB", maxFileCount: 1 },
  })
    .middleware(async () => {
      // Public upload — no auth required (students submit without accounts)
      return {};
    })
    .onUploadComplete(async ({ file }) => {
      // File metadata is returned to the client after upload
      return { key: file.key, url: file.ufsUrl, name: file.name, size: file.size, stamp: stampFile(file.key, file.ufsUrl) };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof uploadRouter;
