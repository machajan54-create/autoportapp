export function requireUpdatedOrder(row: { id: string } | null): void {
  if (!row) throw new Error("Objednávku nelze upravit nebo k ní nemáte přístup.");
}