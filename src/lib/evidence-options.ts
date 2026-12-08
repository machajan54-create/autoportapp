import { z } from "zod";

export const EVIDENCE_HANDOVER_PEOPLE = ["Lenka Márová", "Klára Hanousková", "Lukáš Hykš"] as const;
export const EVIDENCE_LOCATIONS = ["Kalt", "Zahrada", "OP Tiger", "Dvůr", "Předávací místnost", "Jiné"] as const;
export const evidenceLocationSchema = z.union([z.enum(EVIDENCE_LOCATIONS), z.literal("")]).nullable().optional();