import { describe, expect, it } from "vitest";
import { safeCsvCell } from "../csv-safety";
import { auditSearchLiteral } from "../audit-search";
import { requireUpdatedOrder } from "../order-mutation";
import { normalizeInbound } from "../inbound-email";

describe("Spreadsheet export safety", () => {
  it.each(["=1+1", "+SUM(A1)", "-1+1", "@SUM(A1)", "\t =1+1", "\r\n@SUM(A1)"])("neutralizes %j", value => {
    expect(safeCsvCell(value)).toBe(`"'${value}"`);
  });
  it("keeps embedded delimiters and line breaks inside a single quoted cell", () => {
    expect(safeCsvCell('text;"quoted"\nline')).toBe('"text;""quoted""\nline"');
    expect(safeCsvCell(-12)).toBe('"-12"');
  });
});
describe("Order event authorization", () => {
  it("rejects a signature operation that updated no authorized order", () => {
    expect(()=>requireUpdatedOrder(null)).toThrow();
    expect(()=>requireUpdatedOrder({id:"order"})).not.toThrow();
  });
});
describe("Inbound address parsing", () => {
  it("handles long malicious whitespace without a backtracking matcher", () => {
    expect(normalizeInbound({From:" ".repeat(200000)+"<"})).toBeNull();
    expect(normalizeInbound({From:'"Jan Novák" <jan@example.com>'})?.from).toEqual({name:"Jan Novák",email:"jan@example.com"});
  });
});
describe("Audit filter literal", () => {
  it("quotes punctuation and escapes quotation marks and backslashes", () => {
    expect(auditSearchLiteral('x,action.eq.delete')).toBe('"%x,action.eq.delete%"');
    expect(auditSearchLiteral('"\\')).toBe('"%\\"\\\\%"');
  });
});