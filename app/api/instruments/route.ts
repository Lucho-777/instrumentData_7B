import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/db";
import { instrumentSchema } from "@/lib/instruments";

export const runtime = "nodejs";

export async function GET() {
  try {
    const sql = getDatabase();
    const instruments = await sql`
      SELECT id, person_name, instrument_name, instrument_type,
             part_number, serial_number, photo_url, created_at, updated_at
      FROM instruments
      ORDER BY created_at DESC
    `;

    return NextResponse.json(instruments);
  } catch (error) {
    console.error("No se pudo obtener el inventario:", error);
    return NextResponse.json(
      { error: "No se pudo cargar el inventario. Revisá la conexión con la base de datos." },
      { status: 503 },
    );
  }
}

export async function POST(request: Request) {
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
    const [instrument] = await sql`
      INSERT INTO instruments (
        person_name, instrument_name, instrument_type,
        part_number, serial_number, photo_url
      ) VALUES (
        ${parsed.data.person_name}, ${parsed.data.instrument_name},
        ${parsed.data.instrument_type}, ${parsed.data.part_number},
        ${parsed.data.serial_number}, ${parsed.data.photo_url}
      )
      RETURNING id, person_name, instrument_name, instrument_type,
                part_number, serial_number, photo_url, created_at, updated_at
    `;

    return NextResponse.json(instrument, { status: 201 });
  } catch (error) {
    console.error("No se pudo crear el instrumento:", error);
    return NextResponse.json(
      { error: "No se pudo guardar el instrumento. Revisá la conexión con la base de datos." },
      { status: 503 },
    );
  }
}
