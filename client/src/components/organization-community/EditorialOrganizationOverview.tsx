import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { listTeamSeasons, readTeamSeason } from "@/lib/teamSports";
import { seasonHref } from "@/lib/seasonNavigation";
import ConsumerBrandingHero from "@/components/branding/ConsumerBrandingHero";
import EditorialMatchup from "@/components/team-sports/EditorialMatchup";
import { OrganizationPosts } from "@/features/organization-posts/OrganizationPosts";
import OrganizationPhotoGallery from "@/components/OrganizationPhotoGallery";
import { sportRegistration } from "@/lib/sportNavigation";
import type { ReactNode } from "react";

export default function EditorialOrganizationOverview({id,sport,team,events,eventsHref,seasonsHref,newsHref,photosHref}:{
  id:string;sport:string;team:boolean;events:ReactNode;eventsHref:string;seasonsHref:string;newsHref:string;photosHref:string;
}) {
  const seasons=useQuery({
    queryKey:["team-seasons","public","guest",id,sport,1],
    queryFn:()=>listTeamSeasons(id,sport,1),
    enabled:team,staleTime:30000,retry:false,
  });
  const featured=seasons.data?.items.slice().sort((a,b)=>{
    const now=Date.now(), activeA=Date.parse(a.endsOn)>=now, activeB=Date.parse(b.endsOn)>=now;
    return activeA!==activeB ? Number(activeB)-Number(activeA) :
      activeA ? a.startsOn.localeCompare(b.startsOn) : b.startsOn.localeCompare(a.startsOn);
  })[0];
  const season=useQuery({
    queryKey:["team-season","public","guest",id,sport,featured?.id],
    queryFn:()=>readTeamSeason(featured!.id,id,sport),
    enabled:team&&!!featured,staleTime:15000,retry:false,
  });
  const d=season.data;
  const games=d?.games.filter(g=>!g.competition?.bye && g.status!=="cancelled" && g.status!=="final" && Date.parse(g.startsAt)>=Date.now() && !d.results.some(r=>r.gameId===g.id&&r.status==="final")).sort((a,b)=>a.startsAt.localeCompare(b.startsAt)).slice(0,3)||[];
  return <div className="editorial-org-overview">
    <div className="editorial-org-columns">
      <section className="editorial-column">
        <div className="editorial-section-heading"><h2>Upcoming events</h2><Link href={eventsHref}>View all →</Link></div>
        {team ? seasons.isPending || (featured && season.isPending) ? <p role="status">Loading schedule…</p> : seasons.isError || season.isError ? <p role="alert">Schedule unavailable. <button onClick={()=>void (seasons.isError?seasons.refetch():season.refetch())}>Retry</button></p> : games.length && d ? games.map(game=><EditorialMatchup key={game.id} data={{seasonId:d.id,organizationId:id,sportKey:sport,periodLabel:d.periodLabel,scoreLabel:d.scoreLabel,game,result:d.results.find(r=>r.gameId===game.id)||null,teams:d.teams,playerStats:d.playerStats||[]}}/>) : <p className="editorial-empty">No upcoming games in the featured season. See the full schedule for more.</p> : events}
      </section>
      <section className="editorial-column">
        <div className="editorial-section-heading"><h2>{team?"Featured season":"Get involved"}</h2><Link href={team?seasonsHref:sportRegistration(sport)}>{team?"All seasons →":"Registration →"}</Link></div>
        {team ? seasons.isPending?<p role="status">Loading seasons…</p>:seasons.isError?<p role="alert">Seasons unavailable. <button onClick={()=>void seasons.refetch()}>Retry</button></p>:featured?<div className="editorial-featured-season">
          <ConsumerBrandingHero kind="season" id={featured.id} organizationId={id} sport={sport} name={`${featured.leagueName} · ${featured.name}`}/>
          <p>{featured.startsOn} – {featured.endsOn}</p>
          {d&&<p>{d.teams.length} teams · {d.games.length} scheduled games</p>}
          <Link className="editorial-ticket-action" href={seasonHref(sport,featured.id,id)}>Explore season →</Link>
        </div>:<p className="editorial-empty">Published seasons will appear here.</p>:<div className="editorial-empty">Find the next competition and register to participate.</div>}
      </section>
      <section className="editorial-column editorial-org-news">
        <div className="editorial-section-heading"><h2>Latest news</h2><Link href={newsHref}>View all →</Link></div>
        <OrganizationPosts organizationId={id} previewLimit={3}/>
      </section>
    </div>
    <div className="editorial-org-photos">
      <div className="editorial-section-heading"><h2>Community photos</h2><Link href={photosHref}>View gallery →</Link></div>
      <OrganizationPhotoGallery organizationId={id} previewLimit={6}/>
    </div>
  </div>;
}
