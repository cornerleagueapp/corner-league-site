const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), Module = require("node:module"), ts = require("typescript");
const React = require("react"), {renderToStaticMarkup} = require("react-dom/server");
const file = path.resolve(__dirname,"../client/src/components/sport-hub/SportEditorialColumns.tsx");
const mock = new Module(file,module); mock.paths=module.paths;
const requests=[], configs=[];
const item=(id,sport,kind)=>({id,sport,kind,name:id,href:"/articles"});
const deps={
  "wouter":{Link:({children,...props})=>React.createElement("a",props,children)},
  "@tanstack/react-query":{useQueries:({queries})=>{configs.splice(0,configs.length,...queries);return queries.map(q=>({data:[]}));}},
  "@/features/discovery/api":{discovery:async (route,params,signedIn)=>{
    requests.push({route,params,signedIn});
    const items=[item("Basketball item","basketball",params.kind||"articles"),item("Other sport","golf",params.kind||"articles")];
    return route==="feed"?{items}:{groups:[{kind:params.kind,items}]};
  }},
  "@/features/discovery/DiscoveryCards":{DiscoveryCard:({item})=>React.createElement("span",null,item.name)},
  "@/lib/sportNavigation":{sportDirectory:s=>"/sports/"+s+"/organizations"},
  "@/lib/sportVisuals":{sportVisual:s=>({label:s})},
};
mock.require=name=>deps[name]??require(name);
mock._compile(ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2021,esModuleInterop:true}}).outputText,file);
(async()=>{
  const html=renderToStaticMarkup(React.createElement(mock.exports.default,{sport:"basketball"}));
  for(const label of ["Organizations","Latest stories","Upcoming events"])assert(html.includes(label));
  assert.equal(configs.length,3);
  for(const q of configs){
    const items=await q.queryFn({signal:new AbortController().signal});
    assert.equal(items.length,1);
    assert.equal(items[0].sport,"basketball");
  }
  assert.deepEqual(requests.map(r=>[r.route,r.params.kind||"feed"]),[["search","organizations"],["feed","feed"],["search","events"]]);
  assert(requests.every(r=>!r.signedIn&&r.params.sport==="basketball"));
  console.log("PASS editorial sport columns use supported public feed/directory endpoints, isolate sports, and render all three sections.");
})().catch(e=>{console.error(e);process.exitCode=1;});
