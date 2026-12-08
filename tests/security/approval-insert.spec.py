"""Run with a temporary signed-in employee and APP_TEST_EMPLOYEE_ID / APP_TEST_USER_ID."""
import asyncio
import json
import os
from pathlib import Path
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context


async def main():
    user_id = os.environ["APP_TEST_USER_ID"]
    employee_id = os.environ["APP_TEST_EMPLOYEE_ID"]
    endpoint = os.environ["VITE_SUPABASE_URL"]
    key = os.environ["VITE_SUPABASE_PUBLISHABLE_KEY"]
    created = []
    cases = [
        ("purchases", {"title": "Security test", "requested_by": user_id}, "status", "pending"),
        ("suppliers", {"name": "Security test", "requested_by": user_id}, "status", "pending"),
        ("attendance_absences", {"employee_id": employee_id, "type": "jine", "start_date": "2026-12-08", "end_date": "2026-12-08"}, "status", "pending"),
        ("attendance_records", {"employee_id": employee_id, "date": "2026-12-08", "check_in": "2026-12-08T08:00:00Z"}, "approval_status", "submitted"),
    ]
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        page = await context.new_page()
        await page.goto("http://localhost:8080/dochazka", wait_until="networkidle")
        for table, row, field, allowed in cases:
            for status in ["approved", allowed]:
                result = await page.evaluate("""async ({endpoint,key,table,row}) => {
                  let token;
                  for(let i=0;i<localStorage.length;i++) {
                    const storageKey=localStorage.key(i);
                    if(!storageKey || !storageKey.endsWith('-auth-token')) continue;
                    const session=JSON.parse(localStorage.getItem(storageKey));
                    if(session?.access_token) token=session.access_token;
                  }
                  if(!token) throw new Error('Test session missing');
                  const response=await fetch(`${endpoint}/rest/v1/${table}`, {
                    method:'POST', headers:{apikey:key,Authorization:`Bearer ${token}`,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(row)
                  });
                  const body=await response.json();
                  return {status:response.status,ids:Array.isArray(body)?body.map(r=>r.id):[]};
                }""", {"endpoint": endpoint, "key": key, "table": table, "row": {**row, field: status}})
                created.extend({"table": table, "id": record_id} for record_id in result["ids"])
                Path("/tmp/browser/approval-created.json").write_text(json.dumps(created))
                if status == "approved":
                    assert result["status"] == 403, f"{table}: own approval was not rejected"
                else:
                    assert result["status"] == 201, f"{table}: ordinary request was rejected"
                print(f"{table}: {status} -> {result['status']}")
        await browser.close()


asyncio.run(main())