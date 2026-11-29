import { useQueries } from "@tanstack/react-query";
import { Link } from "wouter";
import { discovery, type DiscoveryGroup, type DiscoveryItem } from "@/features/discovery/api";
import { DiscoveryCard } from "@/features/discovery/DiscoveryCards";
import { sportDirectory } from "@/lib/sportNavigation";
import { sportVisual } from "@/lib/sportVisuals";
const groups = [
  {kind:"organizations",title:"Organizations"},
  {kind:"articles",title:"Latest stories"},
  {kind:"events",title:"Upcoming events"},
] as const;
export default function SportEditorialColumns({sport}:{sport:string}) {
  const queries=useQueries({queries:groups.map(group=>({
    queryKey:["sport-editorial-discovery",sport,group.kind],
    queryFn:async ({signal}:{signal:AbortSignal})=>{
      // Empty-text directory browsing is supported only for organizations/events.
      // The chronological sport feed is the source for published news.
      const items=group.kind==="articles" ?
        (await discovery<{items:DiscoveryItem[]}>("feed",{page:"1",cursor:"start",sport},false,signal)).items.filter(item=>item.kind==="articles") :
        (await discovery<{groups:DiscoveryGroup[]}>("search",{q:"",kind:group.kind,page:"1",sport},false,signal)).groups.find(g=>g.kind===group.kind)?.items || [];
      return items.filter(item=>item.sport===sport).filter(item=>group.kind!=="events" || !item.date || Date.parse(item.date)>=Date.now());
    },
    staleTime:60000,retry:false,
  }))});
  return <div className="editorial-sport-columns">
    {groups.map((group,index)=>{
      const query=queries[index], items=query.data || [];
      const href=group.kind==="organizations"?sportDirectory(sport):group.kind==="events"?`/sports/${sport}/events`:`/articles?sport=${encodeURIComponent(sport)}`;
      return <section className="editorial-column" key={group.kind}>
        <div className="editorial-section-heading"><div><small>{sportVisual(sport).label}</small><h2>{group.title}</h2></div><Link href={href}>View all →</Link></div>
        {query.isPending?<p role="status">Loading…</p>:query.isError?<p role="alert">Could not load this section. <button onClick={()=>void query.refetch()}>Retry</button></p>:items.length?items.slice(0,3).map(item=><DiscoveryCard key={item.id} item={item}/>):<p className="editorial-empty">No published {group.kind==="articles"?"stories":group.kind} yet. <Link href={href}>Explore {group.title.toLowerCase()} →</Link></p>}
      </section>;
    })}
  </div>;
}
