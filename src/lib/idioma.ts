import { cookies } from "next/headers"
import { lerIdioma, type Idioma } from "./textos"

/** Idioma escolhido nas bandeiras, guardado em cookie para as telas já saírem traduzidas do servidor. */
export async function idiomaAtual(): Promise<Idioma> {
  return lerIdioma((await cookies()).get("idioma")?.value)
}
