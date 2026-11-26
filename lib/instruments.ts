import { z } from "zod";

export const instrumentTypes = [
  "Altímetro",
  "Motor",
  "Servo",
  "GPS",
  "Otro",
] as const;

export const instrumentSchema = z.object({
  person_name: z.string().trim().min(1, "Ingresá el nombre de la persona.").max(120),
  instrument_name: z
    .string()
    .trim()
    .min(1, "Ingresá el nombre del instrumento.")
    .max(160),
  instrument_type: z.enum(instrumentTypes),
  part_number: z.string().trim().min(1, "Ingresá el número de parte.").max(120),
  serial_number: z.string().trim().min(1, "Ingresá el número de serie.").max(120),
  photo_url: z
    .string()
    .url("La dirección de la foto no es válida.")
    .nullable(),
});

export type InstrumentInput = z.infer<typeof instrumentSchema>;

export type Instrument = InstrumentInput & {
  id: string;
  created_at: string;
  updated_at: string;
};
