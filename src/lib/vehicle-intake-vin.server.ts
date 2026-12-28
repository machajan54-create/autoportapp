import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { extractVin } from "@/lib/vehicle-intake";

/** Přečte VIN z fotky štítku, skla nebo technického průkazu. */
export async function readIntakeVinFromImage(image: string): Promise<{ vin: string | null; error: string | null }> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions:
        "Na fotce je VIN vozidla (štítek, ražba, čelní sklo nebo technický průkaz). Přepiš přesně jen 17 znaků VIN bez mezer a bez dalšího textu. " +
        "VIN neobsahuje písmena I, O a Q. Když VIN na fotce není nebo není čitelný celý, odpověz pouze NENALEZENO. Nic nedomýšlej.",
      input: [{ role: "user", content: [{ type: "input_image", image_url: image, detail: "high" }] }],
    });
    let text = "";
    for await (const ev of stream) {
      if (ev.type === "response.output_text.delta") text += ev.delta;
    }
    const vin = extractVin(text);
    return vin ? { vin, error: null } : { vin: null, error: "VIN se z fotky nepodařilo přečíst. Zkuste to zblízka a ostře, nebo ho napište ručně." };
  } catch (e) {
    console.error("[vehicle-intake-vin]", e instanceof GatewayError ? { code: e.code, ids: e.ids } : e);
    if (e instanceof GatewayError && e.code === "payment_required") return { vin: null, error: "Došel kredit pro AI. VIN prosím napište ručně." };
    return { vin: null, error: "Čtení VIN teď nefunguje. Napište ho prosím ručně." };
  }
}
