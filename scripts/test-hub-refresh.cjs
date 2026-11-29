const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  Module = require("node:module"),
  ts = require("typescript"),
  React = require("react"),
  { renderToStaticMarkup: render } = require("react-dom/server");
function compile(rel, mocks = {}) {
  const f = path.resolve(rel),
    m = new Module(f, module);
  m.paths = module.paths;
  m.require = (n) => {
    if (n === "@/components/events/EventDateScroller")
      return {
        default: () => null,
        useEventDay: () => ["2027-02-04", () => {}],
      };
    if (n === "@/lib/eventDay")
      return {
        dayWindow: () => ({
          from: "2027-02-04T00:00:00Z",
          to: "2027-02-05T00:00:00Z",
        }),
      };
    return mocks[n] ?? require(n);
  };
  m._compile(
    ts.transpileModule(fs.readFileSync(f, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2020,
      },
    }).outputText,
    f,
  );
  return m.exports;
}
const nav = compile("client/src/lib/sportNavigation.ts"),
  visual = compile("client/src/lib/sportVisuals.ts"),
  Link = ({ href, children, ...props }) =>
    React.createElement("a", { href, ...props }, children);
for (const sport of ["jet-ski", "basketball", "soccer", "golf", "motocross"]) {
  assert(
    nav
      .sportMoreLinks(sport)
      .some(
        (l) =>
          l.label === "Registration" && l.href === nav.sportRegistration(sport),
      ),
  );
  if (sport !== "jet-ski")
    assert.equal(nav.routeSport(nav.sportRegistration(sport)), sport);
}
const Cards = compile("client/src/components/sport-hub/SportHubSections.tsx", {
  wouter: { Link },
  "@/lib/sportNavigation": nav,
  "@/lib/sportVisuals": visual,
}).default;
const html = render(React.createElement(Cards, { sport: "basketball" }));
assert.equal((html.match(/<h3>/g) || []).length, 6);
for (const href of [
  "/sports/basketball/organizations",
  "/community?sport=basketball",
  "/racer?sport=basketball",
  "/sports/basketball/events",
  "/articles?sport=basketball",
  "/sports/basketball/registration",
])
  assert(html.includes(`href="${href}"`));
assert(!html.includes("Fantasy"));
let mode = "current",
  calls = [];
const game = (id, date = "2026-10-25T12:00:00Z") => ({
  sportKey: "basketball",
  game: { id, startsAt: date },
});
const api = compile("client/src/lib/hubGames.ts", {
  "./sportRegistration": {
    publicSportData: async (url) => {
      calls.push(url);
      const p = new URL("https://test" + url).searchParams,
        status = p.get("status"),
        page = Number(p.get("page"));
      if (mode === "wrong") return { sportKey: "jet-ski", items: [], total: 0 };
      let items =
        mode === "current"
          ? status === "live"
            ? [game("live")]
            : [game("next")]
          : status === "past"
            ? page === 1
              ? [game("old")]
              : [game("new-1"), game("new-2")]
            : [];
      return {
        sportKey: "basketball",
        items,
        total: mode === "past" && status === "past" ? 8 : items.length,
        page,
        limit: 6,
      };
    },
  },
});
(async () => {
  assert.deepEqual(
    (await api.loadHubGames("basketball")).map((g) => g.game.id),
    ["live", "next"],
  );
  assert.equal(calls.length, 2);
  mode = "past";
  calls = [];
  assert.deepEqual(
    (await api.loadHubGames("basketball")).map((g) => g.game.id),
    ["new-2", "new-1"],
  );
  assert(calls.some((c) => c.includes("page=2")));
  mode = "wrong";
  await assert.rejects(api.loadHubGames("basketball"), /match this sport/);
  assert.equal(api.shortName("Crown Town League"), "CTL");
  let enabled = [];
  const Matchup = compile("client/src/components/team-sports/EditorialMatchup.tsx", {
    wouter:{Link},
    "./TeamLogo": {default:()=>null},
    "./GameCard": {gameStatus:()=>"past",gameHref:(s,se,g,o)=>`/sports/${s}/games/${se}/${g}?org=${o}`},
    "@/components/admissions/GameTickets": {GameTickets:()=>null},
    "@/components/sport-hub/SportArtwork": {default:()=>null},
    "@/assets/sport-banners/basketball-editorial.webp": "basketball.webp",
    "@/lib/teamSports": {readTeamSeason:()=>{}},
    "@tanstack/react-query": {useQuery:config=>{enabled.push(config.enabled);return {};}},
  }).default;
  let state = ["upcoming", 1], stateIndex = 0, filterQuery;
  const Strip = compile("client/src/components/sport-hub/HubGameCarousel.tsx", {
    react: {...React, useState: () => {
      const i = stateIndex++;
      return [state[i], value => { state[i] = typeof value === "function" ? value(state[i]) : value; }];
    }},
    wouter: { Link },
    "@/lib/hubGames": { ...api, loadHubGames: async () => [] },
    "@/components/team-sports/EditorialMatchup": {default:Matchup},
    "@/lib/teamSports": { readTeamSeason: () => {} },
    "@/lib/sportNavigation": nav,
    "@/components/team-sports/TeamLogo": { default: () => null },
    "@/components/team-sports/GameCard": {
      gameStatus: () => "past",
      gameHref: (s, se, g, o) => `/sports/${s}/games/${se}/${g}?org=${o}`,
    },
    "@tanstack/react-query": {
      useQuery: (config) => {
        if (config.queryKey[0] === "sport-hub-score-strip") {
          filterQuery = config;
          return {
            data: {
              total: 1,
              items: [
                {
                  ...game("final"),
                  organizationId: "org",
                  organizationName: "Crown Town League",
                  seasonId: "season",
                  game: {
                    id: "final",
                    startsAt: "2026-10-25T12:00:00Z",
                    homeTeamId: "a",
                    awayTeamId: "b",
                  },
                  result: { status: "final", homeScore: 0, awayScore: 12 },
                  teams: [
                    { id: "a", name: "Home Team" },
                    { id: "b", name: "Away Team" },
                  ],
                },
              ],
            },
          };
        }
        enabled.push(config.enabled);
        return {};
      },
    },
  }).default;
  const strip = render(React.createElement(Strip, { sport: "basketball" }));
  assert(strip.includes("Upcoming") && strip.includes("Past games") && strip.includes("View full schedule"));
  assert(!strip.includes("Choose date"));
  assert.deepEqual(filterQuery.queryKey, ["sport-hub-score-strip", "basketball", "upcoming", 1]);
  mode = "current";
  calls = [];
  await filterQuery.queryFn();
  assert(new URL("https://test" + calls[0]).searchParams.get("status") === "upcoming");
  assert(!calls[0].includes("from=") && !calls[0].includes("to="));
  state = ["upcoming", 3]; stateIndex = 0;
  const tree = Strip({sport:"basketball"});
  function find(node, predicate) {
    if (!node || typeof node !== "object") return undefined;
    if (predicate(node)) return node;
    for (const child of React.Children.toArray(node.props?.children)) {
      const found = find(child, predicate); if (found) return found;
    }
  }
  find(tree, n => n.type === "button" && n.props.children === "Past games").props.onClick();
  assert.deepEqual(state, ["past", 1]);
  state = ["past", 4]; stateIndex = 0;
  const mobileTree = Strip({sport:"basketball"});
  const dropdown = find(mobileTree, n => n.type === "select" && n.props["aria-label"] === "Game status");
  assert(dropdown && dropdown.props.value === "past");
  dropdown.props.onChange({target:{value:"live"}});
  assert.deepEqual(state, ["live", 1]);
  stateIndex = 0; Strip({sport:"basketball"});
  await filterQuery.queryFn();
  assert(new URL("https://test" + calls.at(-1)).searchParams.get("status") === "live");
  state = ["past", 1];
  stateIndex = 0; Strip({sport:"basketball"});
  await filterQuery.queryFn();
  assert(new URL("https://test" + calls.at(-1)).searchParams.get("status") === "past");

  assert(strip.includes("Final"));
  assert(strip.includes('<b>0</b>'));
  assert(strip.includes('<b>12</b>'));
  assert(strip.indexOf("Away Team") < strip.lastIndexOf("Home Team"));
  assert.deepEqual(enabled, [false]);
  assert(strip.includes("editorial-matchup-list") && strip.includes("VS"));
  console.log(
    "PASS sport registration destinations, six hub sections, live/upcoming ordering, latest-page results fallback, sport isolation, zero scores and no unnecessary record requests.",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
