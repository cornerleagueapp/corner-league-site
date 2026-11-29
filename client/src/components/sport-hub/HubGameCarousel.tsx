import EditorialMatchup from "@/components/team-sports/EditorialMatchup";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { hubGamePage } from "@/lib/hubGames";
export default function HubGameCarousel({ sport }: { sport: string }) {
  const [status, setStatus] = useState("upcoming");
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ["sport-hub-score-strip", sport, status, page],
    queryFn: () => hubGamePage(sport, status, page),
    staleTime: 30000,
    refetchInterval: status === "live" ? 30000 : false,
    retry: false,
  });
  return (
    <section
      id="upcoming-events"
      className="cl-hub-scores"
      aria-label="Scores and schedule"
    >
      <div className="cl-hub-section-heading">
        <div>
          <p className="cl-eyebrow">Around your sport</p>
          <h2>Scores & schedule</h2>
        </div>
        <Link href={`/sports/${sport}/events`}>View full schedule →</Link>
      </div>
      <div className="editorial-schedule-filters" role="group" aria-label="Game status">
        <div className="editorial-schedule-buttons">
          {[
          ["upcoming", "Upcoming"],
          ["live", "Live"],
          ["past", "Past games"],
          ["all", "All games"],
          ["cancelled", "Cancelled"],
        ].map(([value, label]) => (
          <button key={value} type="button" aria-pressed={status === value}
            onClick={() => { setStatus(value); setPage(1); }}>{label}</button>
        ))}
        </div>
        <label className="editorial-schedule-select">
          <span>Status</span>
          <select aria-label="Game status" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            {[
          ["upcoming", "Upcoming"],
          ["live", "Live"],
          ["past", "Past games"],
          ["all", "All games"],
          ["cancelled", "Cancelled"],
        ].map(([value,label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <span className="editorial-schedule-count" role="status">{q.data ? `${q.data.total} ${q.data.total === 1 ? "game" : "games"}` : ""}</span>
      </div>
      {q.isPending ? (
        <p role="status" className="cl-hub-empty">
          Loading games…
        </p>
      ) : q.isError ? (
        <div className="cl-hub-empty" role="alert">
          Games couldn’t load.{" "}
          <button onClick={() => q.refetch()}>Try again</button>
        </div>
      ) : !q.data.items.length ? (
        <p className="cl-hub-empty">
          No {status === "all" ? "published" : status} games to show. Choose another game status or view the full schedule.
        </p>
      ) : (
        <>
          <div className="editorial-matchup-list">
            {q.data.items.map(data => <EditorialMatchup key={`${data.seasonId}:${data.game.id}`} data={data} tickets records />)}
          </div>
        </>
      )}
      {(page > 1 || (q.data?.total || 0) > (q.data?.limit || 6)) && (
        <nav
          className="cl-sport-pagination"
          aria-label="Game pages"
        >
          <button
            disabled={page === 1 || q.isFetching}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous page
          </button>
          <span>Page {page}</span>
          <button
            disabled={q.isFetching || page * (q.data?.limit || 6) >= (q.data?.total || 0)}
            onClick={() => setPage((p) => p + 1)}
          >
            Next page
          </button>
        </nav>
      )}
    </section>
  );
}
