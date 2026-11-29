import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { readTeamSeason } from "@/lib/teamSports";
import basketballPhoto from "@/assets/sport-banners/basketball-editorial.webp";
import { MapPin } from "lucide-react";
import TeamLogo from "./TeamLogo";
import { gameHref, gameStatus, type GameData } from "./GameCard";
import { GameTickets } from "@/components/admissions/GameTickets";
import SportArtwork from "@/components/sport-hub/SportArtwork";

/** A compact matchup for editorial overview pages; the detailed box score remains available. */
export default function EditorialMatchup({ data, artwork = false, tickets = false, records = false }: {
  data: GameData; artwork?: boolean; tickets?: boolean; records?: boolean;
}) {
  const { game, result, teams } = data;
  const status = gameStatus(game, result);
  const scored = status !== "cancelled" && (result?.status === "final" || result?.status === "in-progress");
  const season=useQuery({
    queryKey:["hub-team-records",data.sportKey,data.organizationId,data.seasonId],
    queryFn:()=>readTeamSeason(data.seasonId,data.organizationId,data.sportKey),
    enabled:records&&!scored,staleTime:60000,retry:false,
  });
  const date = new Date(game.startsAt);
  const href = gameHref(data.sportKey, data.seasonId, game.id, data.organizationId);
  return <article className={`editorial-matchup ${artwork ? "editorial-matchup-artwork" : ""}`}>
    <Link href={href} className="editorial-matchup-link">
      {artwork && (data.sportKey==="basketball"? <img src={basketballPhoto} className="editorial-matchup-photo" alt="" loading="lazy"/>:<SportArtwork sport={data.sportKey} className="editorial-matchup-photo" />)}
      <div className="editorial-matchup-time">
        <small className={status === "live" ? "editorial-live" : ""}>{status === "live" ? "● Live" : status === "cancelled" ? "Cancelled" : scored ? "Final" : status === "past" ? "Result pending" : "Upcoming"}</small>
        <strong>{date.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"})}</strong>
        <span>{date.toLocaleDateString(undefined,{month:"short",day:"numeric"})}</span>
      </div>
      <div className="editorial-matchup-teams">
        {[game.awayTeamId, game.homeTeamId].map((id,index) => {
          const team=teams.find(t=>t.id===id);
          const record=season.data?.standings.flatMap(v=>v.rows).find(r=>r.teamId===id);
          return <div className="editorial-matchup-team" key={index}>
            <TeamLogo team={team} large />
            <div className="editorial-team-copy"><strong>{team?.name || "To be determined"}</strong>{!scored && record && <small>{record.wins}–{record.losses}{record.draws ? `–${record.draws}` : ""}</small>}</div>
            {scored && <b>{index===0 ? result?.awayScore : result?.homeScore}</b>}
          </div>;
        })}
        <span className="editorial-versus">VS</span>
      </div>
      <span className="editorial-matchup-venue"><MapPin size={16}/>{game.venue || "Venue to be announced"}</span>
    </Link>
    {tickets && <GameTickets season={data.seasonId} game={game.id} startsAt={game.startsAt} enabled={status==="upcoming" && !game.competition?.bye} compact />}
  </article>;
}
