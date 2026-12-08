/** Run: bun tests/security/external-pricing.spec.ts. Uses only disposable accounts/vehicles. */
import {createClient} from '@supabase/supabase-js';
import assert from 'node:assert/strict';
import {writeFileSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const url=process.env['SUPABASE_URL'];const key=process.env['SUPABASE_PUBLISHABLE_KEY'];const secret=process.env['SUPABASE_SERVICE_ROLE_KEY'];
if(!url||!key||!secret)throw new Error('Chybí testovací přístup.');
const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
const ids:string[]=[];const vehicles:string[]=[];
async function account(module:'vykupy'|'vykupy_external'|null){
 const email=`security-price-${crypto.randomUUID()}@example.com`;const password=crypto.randomUUID();
 const {data,error}=await admin.auth.admin.createUser({email,password,email_confirm:true});assert.equal(error,null);
 if(!data.user)throw new Error('Chybí testovací účet.');const id=data.user.id;ids.push(id);
 const {error:pe}=await admin.from('profiles').update({approved:true}).eq('id',id);assert.equal(pe,null);
 if(module){const {error}=await admin.from('user_modules').insert({user_id:id,module});assert.equal(error,null);}
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:login,error:le}=await client.auth.signInWithPassword({email,password});assert.equal(le,null);
 return {id,client,session:login.session};
}
try{
 const external=await account('vykupy_external');const full=await account('vykupy');const former=await account(null);
 for(const assignee of [external.id,former.id]){
 const {data,error}=await admin.from('vykupy').insert({znacka:'Citroën',model:'SECURITY-PRICE-TEST',klient:'Testovací klient',created_by:full.id,assignee_id:assignee,vykoupeno_za:151111,prodano_za:222222,naklady:13333,internal_priced_amount:166666,provize_vyplacena:true,external_priced_amount:180000,poznamka:'Internal test'}).select('id').single();
 assert.equal(error,null);if(!data)throw new Error('Chybí testovací vůz.');vehicles.push(data.id);
 }
 const id=vehicles[0];const other=vehicles[1];if(!id||!other)throw new Error('Chybí testovací vozy.');
 const {data:direct,error:de}=await external.client.from('vykupy').select('*').eq('id',id);assert.equal(de,null);assert.equal(direct?.length,0);
 const {data:rows,error:re}=await external.client.rpc('read_vykupy_scoped',{_id:id});assert.equal(re,null);assert.equal(rows?.length,1);
 const row=rows?.[0];assert.ok(row&&typeof row==='object'&&!Array.isArray(row));
 assert.equal(row['vykoupeno_za'],null);assert.equal(row['prodano_za'],null);assert.equal(row['naklady'],0);assert.equal(row['provize_vyplacena'],null);assert.equal(row['internal_priced_amount'],null);
 const {data:denied}=await external.client.rpc('read_vykupy_scoped',{_id:other});assert.equal(denied?.length,0);
 const {error:writeDenied}=await external.client.rpc('save_external_vykup_pricing_input',{_id:other,_values:{external_priced_amount:1}});assert.ok(writeDenied);
 const {error:saveError}=await external.client.rpc('save_external_vykup_pricing_input',{_id:id,_values:{external_priced_amount:190000,external_priced_by:'Test',external_priced_at:null,vykoupeno_za:1,prodano_za:2,naklady:3}});assert.equal(saveError,null);
 const {data:stored}=await admin.from('vykupy').select('vykoupeno_za,prodano_za,naklady,external_priced_amount').eq('id',id).single();
 assert.equal(stored?.vykoupeno_za,151111);assert.equal(stored?.prodano_za,222222);assert.equal(stored?.naklady,13333);assert.equal(stored?.external_priced_amount,190000);
 const {data:fullRows}=await full.client.rpc('read_vykupy_scoped',{_id:id});assert.ok(fullRows?.[0]&&typeof fullRows[0]==='object'&&!Array.isArray(fullRows[0]));assert.equal(fullRows[0]['vykoupeno_za'],151111);
 const {data:formerRows}=await former.client.rpc('read_vykupy_scoped',{_id:other});assert.ok(formerRows?.[0]&&typeof formerRows[0]==='object'&&!Array.isArray(formerRows[0]));assert.equal(formerRows[0]['vykoupeno_za'],151111);
 console.log('Externí čtení interních částek a cizích vozů odmítnuto; externí zápis nemění interní finance; plný a dřívější vlastnický přístup zachován.');
 // Optional end-to-end UI script: secrets stay in /tmp and are never printed.
 if(process.env['APP_EXTERNAL_BROWSER_SCRIPT']){
 const path='/tmp/browser/external-pricing/session.json';
 writeFileSync(path,JSON.stringify({session:external.session,id,storageKey:`sb-${new URL(process.env['VITE_SUPABASE_URL']??url).hostname.split('.')[0]}-auth-token`}),{mode:0o600});
 try {const result=spawnSync('python3',[process.env['APP_EXTERNAL_BROWSER_SCRIPT']],{stdio:'inherit'});assert.equal(result.status,0);}finally{rmSync(path,{force:true});}
 }
}finally{
 for(const id of vehicles){const {error}=await admin.from('vykupy').delete().eq('id',id);assert.equal(error,null);}
 for(const id of ids){const {error}=await admin.auth.admin.deleteUser(id);assert.equal(error,null);}
 console.log('Testovací vozy a účty odstraněny.');
}
