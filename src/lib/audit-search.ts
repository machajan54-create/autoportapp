/** Quoted PostgREST literal: punctuation cannot introduce a filter clause. */
export function auditSearchLiteral(search: string): string {
  return `"%${search.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}%"`;
}