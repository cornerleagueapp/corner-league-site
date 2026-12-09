const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  Module = require("node:module"),
  ts = require("typescript"),
  React = require("react"),
  { renderToStaticMarkup } = require("react-dom/server");
function compile(file, overrides = {}) {
  const m = new Module(file, module);
  m.paths = module.paths;
  m.require = (n) => overrides[n] ?? require(n);
  m._compile(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    file,
  );
  return m.exports;
}
const apiCalls = [];
let fail = true;
const api = {
  apiFetch: async (path, opts) => {
    apiCalls.push([path, opts]);
    return {
      ok: !fail,
      json: async () =>
        fail
          ? { message: "Temporary failure" }
          : { status: true, data: { ticketIds: ["pass-one"] } },
    };
  },
};
const data = compile("client/src/lib/admissions.ts", {
  "./apiClient": api,
  "./sportRegistration": { unwrapSportData: (x) => x.data ?? x },
});
assert.equal(
  data.admissionRequestError(400, { message: ["Choose a payment method.", "Confirm the quantity."], requestId: "request-123" }).message,
  "Choose a payment method. Confirm the quantity. Reference request-123.",
);
assert.match(data.admissionRequestError(502, null).message, /HTTP 502/);
const now = Date.now(),
  ticketType = {
    id: "type",
    name: "General",
    description: "Join the crowd.",
    capacity: 10,
    issued: 0,
    priceCents: 0,
    currency: "USD",
    coverUrl: null,
    salesStart: new Date(now - 10000).toISOString(),
    salesEnd: new Date(now + 10000).toISOString(),
    entryStart: new Date(now - 10000).toISOString(),
    entryEnd: new Date(now + 10000).toISOString(),
  };
assert.equal(data.admissionAvailability(ticketType, now), "Reserve free pass");
assert.equal(data.isAdmissionBookable(ticketType, now), true);
assert.equal(
  data.isAdmissionBookable({ ...ticketType, issued: 10 }, now),
  false,
);
assert.equal(
  data.admissionAvailability({ ...ticketType, issued: 10 }, now),
  "Sold out",
);
assert.equal(
  data.admissionAvailability({ ...ticketType, priceCents: 100 }, now),
  "Online payments unavailable",
);
assert.equal(
  data.admissionAvailability(
    { ...ticketType, salesEnd: new Date(now - 1).toISOString() },
    now,
  ),
  "Reservations closed",
);
assert.equal(
  data.admissionAvailability(
    { ...ticketType, priceCents: 100, paidCheckoutReady: true },
    now,
  ),
  "Buy tickets",
);
assert.equal(
  data.admissionAvailability({ ...ticketType, reserved: 10 }, now),
  "Sold out",
);
assert.match(data.admissionRequestId(), /^[a-f0-9-]{36}$/);
let states = [],
  refs = [],
  i = 0,
  ri = 0;
const hooks = {
  ...React,
  useState: (v) => {
    const n = i++;
    if (!(n in states)) states[n] = v;
    return [
      states[n],
      (v) => (states[n] = typeof v === "function" ? v(states[n]) : v),
    ];
  },
  useRef: (v) => refs[ri++] ?? (refs[ri - 1] = { current: v }),
  useEffect: () => {},
};
let query = {
  data: {
    event: {
      key: "event:id",
      name: "Race weekend",
      startsAt: new Date(now).toISOString(),
      location: "Beach",
      organizationName: "League",
    },
    items: [
      ticketType,
      { ...ticketType, id: "paid", name: "VIP", priceCents: 10000 },
      { ...ticketType, id: "sold", name: "Sold out", issued: 10 },
    ],
  },
  isPending: false,
  isError: false,
  refetch: async () => {},
};
const Link = (p) => React.createElement("a", p, p.children),
  SEO = () => null;
const picker = compile(
  "client/src/components/admissions/PaymentMethodPicker.tsx",
);
assert.equal(
  picker.selectedAdmissionProvider({
    paidCheckoutReady: true,
    paymentMethods: ["pay_at_event"],
  }),
  "",
);
assert.equal(
  picker.selectedAdmissionProvider({
    paidCheckoutReady: true,
    paymentMethods: ["square", "pay_at_event"],
  }),
  "square",
);
assert.equal(
  picker.selectedAdmissionProvider({ paymentMethods: ["square"] }, "stripe"),
  "",
);
assert.throws(() =>
  data.admissionPaymentUrl("https://square.link.evil.test/pay"),
);
assert.equal(
  data.admissionPaymentUrl("https://square.link/u/test"),
  "https://square.link/u/test",
);
const page = compile("client/src/pages/admissions/admissions.tsx", {
  "@/components/admissions/PaymentMethodPicker": picker,
  "@/components/admissions/StudioPass": {
    StudioPass: "studio-pass",
    downloadTicketImage: async () => {},
  },
  "@/components/admissions/PaidTicketCheckout": {
    PaidTicketCheckout: "paid-checkout",
    TicketOrders: "ticket-orders",
  },
  "@/pages/organizations/SandboxContext": { useSandbox: () => null },
  react: hooks,
  "./admissions.css": {},
  wouter: { Link },
  "@/hooks/useAuth": {
    useAuth: () => ({ user: { id: "account" }, isAuthenticated: true }),
  },
  "@tanstack/react-query": {
    useQuery: () => query,
    useQueryClient: () => ({ invalidateQueries: async () => {} }),
  },
  "@/seo/usePageSEO": { PageSEO: SEO },
  "@/lib/admissions": data,
  "./printTicket": {
    printAdmissionPass: async () => {},
    registerAdmissionPrinting: () => () => {},
  },
  "@/components/ui/dialog": {
    DialogClose: ({ children }) => children,
    Dialog: ({ children }) =>
      React.createElement("div", { role: "dialog" }, children),
    DialogContent: ({ children }) => React.createElement("div", null, children),
    DialogTitle: ({ children }) => React.createElement("h2", null, children),
    DialogDescription: ({ children }) =>
      React.createElement("p", null, children),
  },
});
function nodes(n) {
  if (!n || typeof n !== "object") return [];
  return [n, ...React.Children.toArray(n.props?.children).flatMap(nodes)];
}
function draw() {
  i = ri = 0;
  const n = page.AdmissionPage({ eventKey: "event:id" });
  return n.type(n.props);
}
(async () => {
  let tree = draw();
  let buttons = nodes(tree).filter(
    (n) => n.type === "button" && n.props.children === "Reserve free pass",
  );
  assert.equal(buttons.length, 1);
  assert(
    nodes(tree).some(
      (n) =>
        n.props?.disabled && n.props.children === "Online payments unavailable",
    ),
  );
  await buttons[0].props.onClick();
  await new Promise((r) => setImmediate(r));
  tree = draw();
  assert(nodes(tree).some((n) => n.props?.role === "alert"));
  await nodes(tree)
    .find(
      (n) => n.type === "button" && n.props.children === "Reserve free pass",
    )
    .props.onClick();
  await new Promise((r) => setImmediate(r));
  assert.equal(apiCalls[0][1].body.requestId, apiCalls[1][1].body.requestId);
  assert.equal(apiCalls[0][1].body.quantity, 1);
  assert.equal(apiCalls[0][1].cache, "no-store");
  fail = false;
  tree = draw();
  await nodes(tree)
    .find(
      (n) => n.type === "button" && n.props.children === "Reserve free pass",
    )
    .props.onClick();
  await new Promise((r) => setImmediate(r));
  assert(renderToStaticMarkup(draw()).includes("Your passes are reserved."));
  // Render actual pass markup with a scannable-image placeholder. No browser print is invoked here.
  states = [];
  refs = [];
  i = ri = 0;
  query = {
    data: {
      id: "ticket-one",
      status: "valid",
      qr: "data:image/png;base64,placeholder",
      checkedInAt: null,
      snapshot: {
        eventName: "Race weekend",
        typeName: "General admission",
        organizationName: "League",
        location: "Beach",
        startsAt: new Date(now).toISOString(),
        coverUrl: null,
      },
    },
    isPending: false,
    isError: false,
    isFetching: false,
  };
  let pass = page.TicketPass({
    id: "ticket-one",
    account: "account",
    close: () => {},
  });
  const html = renderToStaticMarkup(pass);
  assert(html.includes("Your admission QR code"));
  assert(html.includes("admission-print-pass"));
  assert(html.includes("One guest"));
  assert(
    nodes(pass).find(
      (n) => n.type === "button" && Array.isArray(n.props.children),
    ).props.disabled,
  );
  nodes(pass)
    .find((n) => n.type === "img" && n.props.alt === "Your admission QR code")
    .props.onLoad();
  i = ri = 0;
  pass = page.TicketPass({
    id: "ticket-one",
    account: "account",
    close: () => {},
  });
  assert.equal(
    nodes(pass).find(
      (n) => n.type === "button" && Array.isArray(n.props.children),
    ).props.disabled,
    false,
  );
  query.data = { ...query.data, status: "cancelled", qr: null };
  i = ri = 0;
  pass = page.TicketPass({
    id: "ticket-one",
    account: "account",
    close: () => {},
  });
  assert(!renderToStaticMarkup(pass).includes("Your admission QR code"));
  assert(renderToStaticMarkup(pass).includes("cancelled"));
  const offer = compile("client/src/components/admissions/AdmissionOffer.tsx", {
    wouter: { Link },
    "@/pages/admissions/admissions": { AdmissionPage: () => null },
  });
  assert(
    renderToStaticMarkup(
      React.createElement(offer.AdmissionOffer, { eventKey: "event:123" }),
    ).includes("/admissions/event%3A123"),
  );
  assert(
    !renderToStaticMarkup(
      React.createElement(offer.AdmissionOffer, {
        eventKey: "event:123",
        sandbox: true,
      }),
    ).includes("href="),
  );
  const app = fs.readFileSync("client/src/App.tsx", "utf8");
  assert(app.includes('path="/tickets"'));
  assert(app.includes('path="/admissions/:key"'));
  assert(
    fs
      .readFileSync("client/src/components/navigation/PublicTopNav.tsx", "utf8")
      .includes("My tickets"),
  );
  const css = fs.readFileSync(
    "client/src/pages/admissions/admissions.css",
    "utf8",
  );
  const print = fs.readFileSync(
    "client/src/pages/admissions/printTicket.ts",
    "utf8",
  );
  assert(print.includes("allow-same-origin allow-modals"));
  assert(print.includes("body>*:not(#cl-ticket-print-root)"));
  assert(!print.includes("askrevan"));
  assert(!/body\s+\*\s*\{\s*visibility/.test(css));
  assert(/min\(100%,\s*300px\)/.test(css));
  assert(css.includes("focus-visible"));
  console.log(
    "PASS admission reservation replay, free/paid/sold-out states, private account keys, pass markup, print readiness, revoked QR removal, and sandbox-safe event links.",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
