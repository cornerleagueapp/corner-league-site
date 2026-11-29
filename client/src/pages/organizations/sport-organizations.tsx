import { useRoute } from "wouter";
import { PageSEO } from "@/seo/usePageSEO";
import { sportVisual } from "@/lib/sportVisuals";
import { isTeamSport } from "@/lib/sportRegistration";
import SportEditorialColumns from "@/components/sport-hub/SportEditorialColumns";
import basketballPhoto from "@/assets/sport-banners/basketball-editorial.webp";
import SportArtwork from "@/components/sport-hub/SportArtwork";
import SportHubSections from "@/components/sport-hub/SportHubSections";
import SportHubGallery from "@/components/sport-hub/SportHubGallery";
import SportCommunitySection from "@/components/sport-hub/SportCommunitySection";
import UpcomingSportEvents from "@/components/sport-hub/UpcomingSportEvents";
import HubGameCarousel from "@/components/sport-hub/HubGameCarousel";
import OrganizationPromoCard from "@/components/OrganizationPromoCard";
type Props = { sportKey?: string; params?: { sportKey: string } };
export default function SportOrganizationsPage({
  sportKey: selected,
  params: routeParams,
}: Props = {}) {
  const [, params] = useRoute("/sports/:sportKey");
  const sport = selected ?? routeParams?.sportKey ?? params?.sportKey ?? "";
  const label = sportVisual(sport).label;
  return (
    <main className="consumer-document-page cl-sport-hub" key={sport}>
      <PageSEO
        title={`${label} hub · Corner League`}
        canonicalPath={`/sports/${sport}`}
      />
      <header className="cl-hub-intro editorial-sport-hero">
        {sport === "basketball" ? <img src={basketballPhoto} className="editorial-sport-art editorial-basketball-art" alt="" fetchPriority="high"/> : <SportArtwork sport={sport} className="editorial-sport-art" />}
        <div className="editorial-sport-copy">
        <p className="cl-eyebrow">Corner League · {label}</p>
        <h1>
          {label}
        </h1>
        <p>
          Discover organizations, follow athletes, find your next competition
          and connect with the {label.toLowerCase()} community.
        </p>
      </div></header>
      {isTeamSport(sport) ? <HubGameCarousel sport={sport} /> : null}
      <SportEditorialColumns sport={sport} />
      <SportHubSections sport={sport} />
      {!isTeamSport(sport) && <UpcomingSportEvents sport={sport} />}
      <SportHubGallery sport={sport} />
      <SportCommunitySection sport={sport} />
      <OrganizationPromoCard />
    </main>
  );
}
