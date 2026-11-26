import { del } from "@vercel/blob";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDatabase } from "@/lib/db";
import { instrumentSchema } from "@/lib/instruments";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

const idSchema = z.string().uuid();

export async function PUT(request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: "El identificador no es válido." }, { status: 400 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = instrumentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Los datos ingresados no son válidos." },
      { status: 400 },
    );
  }

  try {
    const sql = getDatabase();
    const [previous] = await sql`
      SELECT photo_url FROM instruments WHERE id = ${id}
    `;
    if (!previous) {
      return NextResponse.json({ error: "No se encontró el instrumento." }, { status: 404 });
    }

    const [instrument] = await sql`
      UPDATE instruments
      SET person_name = ${parsed.data.person_name},
          instrument_name = ${parsed.data.instrument_name},
          instrument_type = ${parsed.data.instrument_type},
          part_number = ${parsed.data.part_number},
          serial_number = ${parsed.data.serial_number},
          photo_url = ${parsed.data.photo_url},
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING id, person_name, instrument_name, instrument_type,
                part_number, serial_number, photo_url, created_at, updated_at
    `;

    if (
      previous.photo_url &&
      previous.photo_url !== parsed.data.photo_url &&
      process.env.BLOB_READ_WRITE_TOKEN
    ) {
      try {
        await del(previous.photo_url);
      } catch (error) {
        console.error("No se pudo borrar la foto reemplazada:", error);
      }
    }

    return NextResponse.json(instrument);
  } catch (error) {
    console.error("No se pudo actualizar el instrumento:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el instrumento. Revisá la conexión con la base de datos." },
      { status: 503 },
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: "El identificador no es válido." }, { status: 400 });
  }

  try {
    const sql = getDatabase();
    const [instrument] = await sql`
      DELETE FROM instruments
      WHERE id = ${id}
      RETURNING photo_url
    `;

    if (!instrument) {
      return NextResponse.json({ error: "No se encontró el instrumento." }, { status: 404 });
    }

    if (instrument.photo_url && process.env.BLOB_READ_WRITE_TOKEN) {
      try {
        await del(instrument.photo_url);
      } catch (error) {
        console.error("No se pudo borrar la foto del instrumento eliminado:", error);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("No se pudo eliminar el instrumento:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el instrumento. Revisá la conexión con la base de datos." },
      { status: 503 },
    );
  }
}
