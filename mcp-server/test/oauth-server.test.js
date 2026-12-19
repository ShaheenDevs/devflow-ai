test("OAuth consent page safely handles malformed encoded CSRF cookie",async t=>{
 const f=setup(),base=await listen(f.app,t),params=authParams(f);
 const sessionCookie=f.cookies.split("; ")[0];
 const response=await fetch(base+"/oauth/authorize?"+params,{headers:{cookie:sessionCookie+"; devflow_csrf=%E0%A4%A"}});
 assert.equal(response.status,200);assert.match(await response.text(),/name="csrf" value=""/);
});
