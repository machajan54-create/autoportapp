/** Integration regression: bun tests/security/access-helper.spec.ts.
 * Creates disposable accounts, exercises real authenticated RPCs, then removes only test accounts.
 */
import { createClient } from '@supabase/supabase-js';
import assert from 'node:assert/strict';
const url = process.env['SUPABASE_URL'];
const secret = process.env['SUPABASE_SERVICE_ROLE_KEY'];
const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
if (!url || !secret || !key) throw new Error('Chybí testovací přístup.');
const admin = createClient(url, secret, {auth:{persistSession:false,autoRefreshToken:false}});
const ids:string[]=[];
const suffix=crypto.randomUUID();
async function account(name:string, isAdmin=false, isHead=false) {
 const password=crypto.randomUUID()+crypto.randomUUID();
 const email=`security-${name}-${suffix}@example.com`;
 const {data,error}=await admin.auth.admin.createUser({email,password,email_confirm:true});
 if(error || !data.user) throw new Error('Nelze vytvořit testovací účet.');
 const id=data.user.id; ids.push(id);
 const {error:profileError}=await admin.from('profiles').update({approved:true,department:'obchod',is_department_head:isHead}).eq('id',id);
 assert.equal(profileError,null);
 const {error:moduleError}=await admin.from('user_modules').insert({user_id:id,module:'dochazka'});
 assert.equal(moduleError,null);
 if(isAdmin) {const {error}=await admin.from('user_roles').insert({user_id:id,role:'admin'});assert.equal(error,null);}
 const {error:employeeError}=await admin.from('attendance_employees').insert({name:`Security ${name}`,user_id:id,can_approve_absences:isHead});
 assert.equal(employeeError,null);
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {error:loginError}=await client.auth.signInWithPassword({email,password});
 assert.equal(loginError,null);
 return {id,client};
}
async function rpc(client:ReturnType<typeof createClient>, name:string,args:Record<string,string>,expected:boolean){
 const {data,error}=await client.rpc(name,args);assert.equal(error,null);assert.equal(data,expected,`${name}: unexpected authorization`);
}
try {
 const employee=await account('employee');
 const head=await account('head',false,true);
 const manager=await account('admin',true);
 // No user may probe another user's module assignment; their own assignment still works.
 await rpc(employee.client,'has_module',{_user_id:head.id,_module:'dochazka'},false);
 await rpc(employee.client,'has_module',{_user_id:employee.id,_module:'dochazka'},true);
 await rpc(manager.client,'has_module',{_user_id:head.id,_module:'dochazka'},true);
 console.log('Přidělené moduly: cizí dotaz odmítnut, vlastní i administrátorský funguje.');
 // Approval state of other accounts is not exposed to ordinary users.
 await rpc(employee.client,'is_approved_user',{_uid:head.id},false);
 await rpc(employee.client,'is_approved_user',{_uid:employee.id},true);
 await rpc(manager.client,'is_approved_user',{_uid:head.id},true);
 console.log('Schválení účtů: cizí dotaz odmítnut, vlastní i administrátorský funguje.');
 // The actual attendance approver still sees their own privilege.
 await rpc(employee.client,'can_approve_attendance',{_uid:head.id},false);
 await rpc(head.client,'can_approve_attendance',{_uid:head.id},true);
 await rpc(manager.client,'can_approve_attendance',{_uid:head.id},true);
 console.log('Schvalovatel docházky: cizí dotaz odmítnut, vlastní oprávnění zachováno.');
 // Department head can still validate their requester; a third party cannot enumerate this relation.
 await rpc(employee.client,'is_dept_head_of',{_head:head.id,_requester:employee.id},false);
 await rpc(head.client,'is_dept_head_of',{_head:head.id,_requester:employee.id},true);
 await rpc(manager.client,'is_dept_head_of',{_head:head.id,_requester:employee.id},true);
 console.log('Oddělení: cizí dotaz odmítnut, kontrola vlastního týmu vedoucím zachována.');
 const {data:employees,error}=await head.client.from('attendance_employees').select('id').eq('user_id',head.id);
 assert.equal(error,null);assert.equal(employees?.length,1);
 console.log('Načtení docházky uživatelem s modulem zachováno.');
} finally {
 for(const id of ids){
  const {error}=await admin.from('attendance_employees').delete().eq('user_id',id);assert.equal(error,null);
  const {error:deleteError}=await admin.auth.admin.deleteUser(id);assert.equal(deleteError,null);
 }
 console.log('Dočasné testovací účty a zaměstnanci odstraněni.');
}
