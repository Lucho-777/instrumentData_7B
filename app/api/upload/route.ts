import { put } from "@vercel/blob";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const maxFileSize = 5 * 1024 * 1024;

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: "Falta conectar Vercel Blob para guardar fotografías." },
      { status: 503 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "No se pudo leer el archivo enviado." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Seleccioná una fotografía." }, { status: 400 });
  }
  if (!extensions[file.type]) {
    return NextResponse.json(
      { error: "Usá una imagen JPG, PNG o WebP." },
      { status: 400 },
    );
  }
  if (file.size > maxFileSize) {
    return NextResponse.json(
      { error: "La foto debe pesar menos de 5 MB." },
      { status: 400 },
    );
  }

  try {
    const blob = await put(
      `instrument-photos/${crypto.randomUUID()}.${extensions[file.type]}`,
      file,
      { access: "public", contentType: file.type },
    );
    return NextResponse.json({ url: blob.url });
  } catch (error) {
    console.error("No se pudo subir la foto:", error);
    return NextResponse.json(
      { error: "No se pudo guardar la foto en Vercel Blob." },
      { status: 503 },
    );
  }
}
