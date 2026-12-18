"use client";
import { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  Heart,
  Bell,
  Calculator,
  Globe,
  ChevronDown,
  CarFront,
  ShieldCheck,
  Landmark,
  TrendingUp,
  SlidersHorizontal,
  Search,
  MapPin,
  Fuel,
  Gauge,
  Settings2,
  Clock3,
  ArrowRight,
  X,
  Crown,
  UserRound,
  CalendarDays,
  ArrowUpDown,
  Plus,
  Check,
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { cars, estimate } from "./model";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const db = url && key ? createClient(url, key) : null;
const money = (n: number) =>
  "£" +
  n.toLocaleString("en-GB", {
    minimumFractionDigits: n % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  });
const blank = {
  q: "",
  type: 0,
  limit: 16000,
  makes: [] as string[],
  gear: 0,
  fuel: 0,
  ulez: false,
};
type Rule = { filter: typeof blank; channel: string };
function matches(c: (typeof cars)[number], f: typeof blank) {
  return (
    [c.name, c.trim, c.city, c.year]
      .join(" ")
      .toLowerCase()
      .includes(f.q.trim().toLowerCase()) &&
    (!f.type || f.type === (c.police ? 1 : 2)) &&
    (!f.makes.length || f.makes.includes(c.make)) &&
    (!f.gear || f.gear === (c.manual ? 2 : 1)) &&
    (!f.fuel || f.fuel === (c.petrol ? 2 : 1)) &&
    (!f.ulez || !c.unknown) &&
    estimate(c.bid, c.value).total <= f.limit
  );
}
function Clock({ minutes, ro }: { minutes: number; ro: boolean }) {
  const [s, set] = useState(minutes * 60);
  useEffect(() => {
    const tick = () => {
      const saved = Number(localStorage.demoStart);
      const start = saved && Date.now() - saved < 86400000 ? saved : Date.now();
      localStorage.demoStart = start;
      set(Math.max(0, Math.ceil(minutes * 60 - (Date.now() - start) / 1000)));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [minutes]);
  return (
    <span className={s < 7200 ? "urgent" : "timer"}>
      <Clock3 size={14} />
      {s
        ? [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
            .map((n) => String(n).padStart(2, "0"))
            .join(":")
        : ro
          ? "Închis"
          : "Ended"}
    </span>
  );
}
export default function Home() {
  const [ro, lang] = useState(false),
    t = (en: string, r: string) => (ro ? r : en);
  const [f, filter] = useState(blank),
    [sort, order] = useState(0),
    [fav, star] = useState<number[]>([]),
    [rules, save] = useState<Rule[]>([]),
    [only, setOnly] = useState(false),
    [panel, setPanel] = useState(""),
    [id, pick] = useState(0),
    [expanded, toggle] = useState(false),
    [values, calc] = useState([4850, 8900, 10000, 12.5, 20, 0]),
    [tax, taxBid] = useState(false),
    [msg, note] = useState(""),
    [user, login] = useState(""),
    [pro, plan] = useState(false),
    [admin, stats] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    queueMicrotask(() => {
      lang(localStorage.lang === "ro");
      star(JSON.parse(localStorage.fav || "[]"));
      save(JSON.parse(localStorage.rules || "[]"));
    });
    let revision = 0;
    const sub = db?.auth.onAuthStateChange((_, s) => {
      login(s?.user.id || "");
      const current = ++revision;
      plan(false);
      stats(null);
      if (s)
        void fetch("/api/service", {
          method: "POST",
          headers: { Authorization: "Bearer " + s.access_token },
          body: JSON.stringify({ action: "profile" }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((p) => {
            if (p && revision === current) {
              plan(p.pro);
              stats(p.admin);
            }
          })
          .catch(() => console.warn("Profile unavailable"));
    });
    return () => {
      revision++;
      sub?.data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = ro ? "ro" : "en";
  }, [ro]);
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);
  function show(next: string) {
    note("");
    setPanel(next);
  }
  async function service(action: string, data = {}) {
    const token = (await db?.auth.getSession())?.data.session?.access_token;
    if (!token) {
      show("account");
      return;
    }
    const res = await fetch("/api/service", {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      body: JSON.stringify({ action, ...data }),
    });
    if (!res.ok) {
      note(
        t(
          "Service unavailable or access denied.",
          "Serviciu indisponibil sau acces refuzat.",
        ),
      );
      return;
    }
    return res.json();
  }
  function open(i: number, p = "details") {
    pick(i);
    calc([cars[i].bid, cars[i].value, 10000, 12.5, 20, 0]);
    taxBid(false);
    show(p);
  }
  const c = cars[id],
    [bid, value, budget, fee, vat, extras] = values,
    r = estimate(bid, value, budget, fee, vat, tax, extras);
  const police = t("Police seized", "Confiscări poliție"),
    finance = t("Finance repossessed", "Recuperări financiare"),
    all = t("All vehicles", "Toate vehiculele"),
    gear = [
      t("Any transmission", "Orice cutie"),
      t("Automatic", "Automată"),
      t("Manual", "Manuală"),
    ],
    fuel = [
      t("Any fuel", "Orice combustibil"),
      "Diesel",
      t("Petrol", "Benzină"),
    ];
  const list = cars
    .filter((a) => matches(a, f) && (!only || fav.includes(a.id)))
    .sort(
      (a, b) =>
        [
          0,
          a.minutes - b.minutes,
          a.bid - b.bid,
          estimate(b.bid, b.value).saving - estimate(a.bid, a.value).saving,
        ][sort],
    );
  const nav = [
    t("Dashboard", "Panou"),
    t("Favourites", "Favorite"),
    t("Alerts", "Alerte"),
    t("Calculator", "Calculator"),
  ];
  const labels = [
    t("Auction lots", "Vehicule"),
    police,
    finance,
    t("Avg. potential saving", "Economie medie"),
  ];
  const amounts = [
    cars.length,
    cars.filter((a) => a.police).length,
    cars.filter((a) => !a.police).length,
    money(
      Math.round(
        cars.reduce((s, a) => s + estimate(a.bid, a.value).saving, 0) /
          cars.length,
      ),
    ),
  ];
  const titles: Record<string, string> = {
    account: t("Account", "Cont"),
    plans: t("Membership", "Abonament"),
    details: c.name,
    calc: nav[3],
    alerts: nav[2],
  };
  function heart(i: number) {
    return (
      <button
        aria-label={nav[1]}
        aria-pressed={fav.includes(i)}
        className="heart"
        onClick={() => {
          const next = fav.includes(i)
            ? fav.filter((n) => n !== i)
            : [...fav, i];
          star(next);
          localStorage.fav = JSON.stringify(next);
        }}
      >
        <Heart size={19} fill={fav.includes(i) ? "#ff587f" : "none"} />
      </button>
    );
  }
  function change(a: Partial<typeof blank>) {
    filter({ ...f, ...a });
  }
  return (
    <>
      <header>
        <div className="wrap top">
          <button
            className="logo"
            onClick={() => {
              filter(blank);
              setOnly(false);
            }}
          >
            <svg width="44" height="36" viewBox="0 0 44 36">
              <path fill="#8658ff" d="M0 32 20 4h9L9 32Z" />
              <path fill="#508aff" d="M15 32 30 11l13 21H33l-4-7-5 7Z" />
            </svg>
            AutoHunter<span>Car</span>
          </button>
          <nav>
            {[LayoutDashboard, Heart, Bell, Calculator].map((Icon, i) => (
              <button
                key={i}
                className={i === +only ? "active" : ""}
                onClick={() =>
                  i < 2
                    ? (setOnly(!!i), filter(blank))
                    : i === 2
                      ? show("alerts")
                      : open(id, "calc")
                }
              >
                <Icon />
                {nav[i]}
                {i === 1 && fav.length > 0 && <small>{fav.length}</small>}
              </button>
            ))}
          </nav>
          <div className="tools">
            <button onClick={() => show("plans")} className="pro">
              <Crown />
              {pro ? "Pro" : t("Go Pro", "Treci la Pro")}
            </button>
            <button
              onClick={() => {
                localStorage.lang = ro ? "en" : "ro";
                lang(!ro);
              }}
            >
              <Globe />
              {ro ? "RO" : "EN"}
              <ChevronDown size={13} />
            </button>
            <button
              className="avatar"
              aria-label={titles.account}
              onClick={() => show("account")}
            >
              {user ? <Check /> : <UserRound />}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="heading">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1>
                {only ? nav[1] : t("Auction dashboard", "Panou licitații")}
              </h1>
              <small className="demo">● {t("Demo data", "Date demo")}</small>
            </div>
            <p>
              {t(
                "Explore police-seized and finance-repossessed cars across the UK.",
                "Descoperă mașini confiscate și recuperate financiar în Regatul Unit.",
              )}
            </p>
          </div>
          <button className="primary" onClick={() => show("alerts")}>
            <Bell />
            {t("Create alert", "Creează alertă")}
          </button>
        </div>
        <section className="metrics">
          {[CarFront, ShieldCheck, Landmark, TrendingUp].map((Icon, i) => (
            <div
              className="metric box"
              key={i}
              style={{ color: ["#a183ff", "#579aff", "#de84fe", "#32dda7"][i] }}
            >
              <i>
                <Icon size={24} />
              </i>
              <div>
                <p>{labels[i]}</p>
                <b>{amounts[i]}</b>
              </div>
              <svg aria-hidden width="84" height="42" viewBox="0 0 84 42">
                <defs>
                  <linearGradient id={"a" + i} x2="0" y2="1">
                    <stop stopColor="currentColor" stopOpacity=".35" />
                    <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[0, 1].map((j) => (
                  <path
                    key={j}
                    d={
                      "M0 32 " +
                      [
                        "10 26 19 28 29 16 38 22 49 12 58 17 68 6 75 10 84 2",
                        "10 30 21 17 32 25 41 20 49 23 63 9 72 14 84 6",
                        "8 24 17 29 30 20 39 24 52 10 62 17 73 8 84 11",
                        "11 27 19 31 31 18 42 23 54 12 63 16 74 5 84 2",
                      ][i] +
                      (j ? "" : " V42 H0Z")
                    }
                    fill={j ? "none" : "url(#a" + i + ")"}
                    stroke={j ? "currentColor" : "none"}
                    strokeWidth="2"
                  />
                ))}
              </svg>
            </div>
          ))}
        </section>
        <div className="workspace">
          <button className="mobile box" onClick={() => toggle(!expanded)}>
            <SlidersHorizontal />
            {t("Filters", "Filtre")} <ChevronDown />
          </button>
          <aside className={"box " + (expanded ? "expanded" : "")}>
            <div className="between">
              <h3>
                <SlidersHorizontal />
                {t("Filters", "Filtre")}
              </h3>
              <button className="link" onClick={() => filter(blank)}>
                Reset
              </button>
            </div>
            <h4>{t("Auction type", "Tip licitație")}</h4>
            {[all, police, finance].map((s, i) => (
              <label key={i}>
                <input
                  type="radio"
                  name="type"
                  checked={i === f.type}
                  onChange={() => change({ type: i })}
                />
                {s}
                <p className="ml-auto">{amounts[i]}</p>
              </label>
            ))}
            <h4>{t("Max budget incl. fees", "Buget cu taxe")}</h4>
            <input
              type="range"
              aria-label="Budget"
              min="3000"
              max="16000"
              step="100"
              value={f.limit}
              onChange={(e) => change({ limit: +e.target.value })}
            />
            <div className="between">
              <p>£3,000</p>
              <strong>{money(f.limit)}</strong>
            </div>
            <h4>{t("Make", "Marcă")}</h4>
            {cars.map((a) => (
              <label key={a.id}>
                <input
                  type="checkbox"
                  checked={f.makes.includes(a.make)}
                  onChange={(e) =>
                    change({
                      makes: e.target.checked
                        ? [...f.makes, a.make]
                        : f.makes.filter((m) => m !== a.make),
                    })
                  }
                />
                {a.make}
              </label>
            ))}
            <h4>{t("Specifications", "Specificații")}</h4>
            {[gear, fuel].map((arr, i) => (
              <select
                key={i}
                value={i ? f.fuel : f.gear}
                onChange={(e) =>
                  change({ [i ? "fuel" : "gear"]: +e.target.value })
                }
              >
                {arr.map((s, j) => (
                  <option key={j} value={j}>
                    {s}
                  </option>
                ))}
              </select>
            ))}
            <label>
              <input
                type="checkbox"
                checked={f.ulez}
                onChange={() => change({ ulez: !f.ulez })}
              />
              ULEZ ✓
            </label>
          </aside>
          <section className="min-w-0">
            <div className="toolbar">
              <div className="search">
                <Search />
                <input
                  placeholder={t(
                    "Search make, model or location...",
                    "Caută marcă, model sau oraș...",
                  )}
                  value={f.q}
                  onChange={(e) => change({ q: e.target.value })}
                />
              </div>
              <div className="sort">
                <ArrowUpDown />
                <select value={sort} onChange={(e) => order(+e.target.value)}>
                  {[
                    t("Recommended", "Recomandate"),
                    t("Ending soon", "Final apropiat"),
                    t("Lowest bid", "Ofertă minimă"),
                    t("Highest savings", "Economii maxime"),
                  ].map((s, i) => (
                    <option key={i} value={i}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <h3 className="results">
              {t("Matching vehicles", "Rezultate")} <small>{list.length}</small>
            </h3>
            {!list.length && (
              <p>{t("No matching vehicles.", "Niciun rezultat.")}</p>
            )}
            {list.map((a) => {
              const cost = estimate(a.bid, a.value);
              return (
                <article className="box" key={a.id}>
                  <div
                    className="photo"
                    style={{ backgroundImage: "url(/" + a.id + ".webp)" }}
                  >
                    <span className={a.police ? "blue" : "purple"}>
                      {a.police ? (
                        <ShieldCheck size={14} />
                      ) : (
                        <Landmark size={14} />
                      )}
                      {a.police ? police : finance}
                    </span>
                    <Clock minutes={a.minutes} ro={ro} />
                  </div>
                  <div className="info">
                    <div className="between">
                      <h2>{a.name}</h2>
                      {heart(a.id)}
                    </div>
                    <p>{a.trim}</p>
                    <div className="spec">
                      <span>
                        <CalendarDays />
                        {a.year}
                      </span>
                      <span>
                        <Gauge />
                        {a.miles.toLocaleString("en-GB")} mi
                      </span>
                      <span>
                        <Fuel />
                        {fuel[a.petrol ? 2 : 1]}
                      </span>
                      <span>
                        <Settings2 />
                        {gear[a.manual ? 2 : 1]}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span>
                        <MapPin />
                        {a.city}
                      </span>
                      {!a.unknown && <small className="green">ULEZ ✓</small>}
                    </div>
                  </div>
                  <div className="price">
                    <div className="between">
                      <div>
                        <p>{t("Current bid", "Ofertă")}</p>
                        <b>{money(a.bid)}</b>
                      </div>
                      <div className="text-right">
                        <p>{t("Market value", "Piață")}</p>
                        <strong>{money(a.value)}</strong>
                      </div>
                    </div>
                    <div className="between">
                      <p>
                        {t("Est. total", "Total est.")}{" "}
                        <strong>{money(cost.total)}</strong>
                      </p>
                      <small className="green">
                        −{Math.round((cost.saving / a.value) * 100)}% ·{" "}
                        {money(cost.saving)}
                      </small>
                    </div>
                    <button className="primary" onClick={() => open(a.id)}>
                      {t("View details", "Vezi detalii")}
                      <ArrowRight />
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      </main>
      <dialog ref={dialog} onCancel={() => show("")}>
        <div className="between">
          <h2>{titles[panel]}</h2>
          <button aria-label="Close" onClick={() => show("")}>
            <X />
          </button>
        </div>
        {panel === "details" && (
          <>
            <div
              className="photo"
              style={{ backgroundImage: "url(/" + id + ".webp)" }}
            >
              <Clock minutes={c.minutes} ro={ro} />
            </div>
            <strong>
              {c.trim} · {c.year} · {c.city}
            </strong>
            <p>
              {t(
                "Demo only. No registration or verified history. Check real plates with the official services.",
                "Demo fără număr sau istoric verificat. Verifică numere reale pe site-urile oficiale.",
              )}
            </p>
            <div className="between">
              <a
                href="https://www.gov.uk/check-mot-history"
                target="_blank"
                rel="noreferrer"
              >
                MOT ↗
              </a>
              <a
                href="https://tfl.gov.uk/modes/driving/check-your-vehicle/"
                target="_blank"
                rel="noreferrer"
              >
                ULEZ ↗
              </a>
              {heart(id)}
            </div>
          </>
        )}
        {["calc", "details"].includes(panel) && (
          <>
            <div className="grid grid-cols-2 gap-3">
              {[
                t("Bid", "Ofertă"),
                t("Market value", "Valoare piață"),
                t("Budget", "Buget"),
                t("Buyer fee %", "Comision %"),
                "VAT / TVA %",
                t("Extra costs", "Alte costuri"),
              ].map((s, i) => (
                <label key={i}>
                  {s}
                  <input
                    type="number"
                    min="0"
                    value={values[i]}
                    onChange={(e) =>
                      calc(
                        values.map((n, j) =>
                          j === i ? Math.max(0, +e.target.value) : n,
                        ),
                      )
                    }
                  />
                </label>
              ))}
            </div>
            <label>
              <input
                type="checkbox"
                checked={tax}
                onChange={() => taxBid(!tax)}
              />
              {t("Also apply VAT to bid", "Aplică TVA și la ofertă")}
            </label>
            {[
              t("Buyer fee", "Comision"),
              "VAT / TVA",
              t("Total cost", "Cost total"),
              t("Potential saving", "Economie posibilă"),
              t("Maximum bid", "Ofertă maximă"),
            ].map((s, i) => (
              <div className="between" key={i}>
                {s}
                <strong>
                  {money([r.fees, r.tax, r.total, r.saving, r.max][i])}
                </strong>
              </div>
            ))}
            <p>
              {t(
                "Illustrative rates. Confirm terms with the auctioneer.",
                "Tarife orientative. Confirmă condițiile cu organizatorul.",
              )}
            </p>
          </>
        )}
        {panel === "alerts" && (
          <>
            <p>
              {t(
                "Save current filters on this device. Demo previews. Delivery requires an explicit test.",
                "Salvează filtrele pe dispozitiv. Expediere doar prin test explicit.",
              )}
            </p>
            {["Email", "Telegram"].map((channel) => (
              <button
                className="primary"
                key={channel}
                onClick={() => {
                  if (!pro && rules.length) return show("plans");
                  const next = [...rules, { channel, filter: f }];
                  localStorage.rules = JSON.stringify(next);
                  save(next);
                }}
              >
                <Plus />
                {channel} · {money(f.limit)}
              </button>
            ))}
            {rules.map((a, i) => (
              <div key={i}>
                <div className="between">
                  <button
                    className="link"
                    onClick={() => {
                      filter(a.filter);
                      setOnly(false);
                      show("");
                    }}
                  >
                    {a.channel} · {money(a.filter.limit)} · {a.filter.q}
                  </button>
                  <button
                    aria-label="Remove"
                    onClick={() => {
                      const next = rules.filter((_, j) => j !== i);
                      save(next);
                      localStorage.rules = JSON.stringify(next);
                    }}
                  >
                    <X />
                  </button>
                </div>
                <p>
                  {cars
                    .filter((b) => matches(b, a.filter))
                    .map((b) => b.name)
                    .join(", ") || "—"}
                </p>
                {user && (
                  <button
                    className="link"
                    onClick={async () => {
                      const ids = cars
                        .filter((b) => matches(b, a.filter))
                        .map((b) => b.id);
                      if (!ids.length)
                        return note(t("No matches", "Niciun rezultat"));
                      const result = await service("alert", {
                        channel: a.channel,
                        ids,
                      });
                      if (result?.sent)
                        note(t("Test accepted", "Test acceptat"));
                    }}
                  >
                    {t("Send demo to my account", "Trimite demo în contul meu")}
                  </button>
                )}
              </div>
            ))}
          </>
        )}
        {panel === "plans" && (
          <>
            <h3>Free · £0</h3>
            <p>
              {t(
                "Search, favourites, calculator and one demo alert.",
                "Căutare, favorite, calculator și o alertă demo.",
              )}
            </p>
            <h3>Pro · Stripe Test</h3>
            <p>
              {t(
                "Unlimited demo alerts. Test checkout only.",
                "Alerte demo nelimitate. Doar plată de test.",
              )}
            </p>
            <button
              className="primary"
              onClick={async () => {
                if (!db) return show("account");
                const data = await service("checkout");
                if (data?.url) location.assign(data.url);
              }}
            >
              {pro
                ? t("Manage subscription", "Gestionează abonamentul")
                : t("Try Pro", "Încearcă Pro")}
            </button>
          </>
        )}
        {panel === "account" &&
          (!db ? (
            <p>
              {t(
                "Guest demo. Configure Supabase to enable sign-in and test billing.",
                "Mod demo. Configurează Supabase pentru acces și plăți de test.",
              )}
            </p>
          ) : user ? (
            <>
              <p>{pro ? "Pro" : "Free"}</p>
              {admin !== null && (
                <>
                  <h3>Admin</h3>
                  <p>
                    Demo · {cars.length} {labels[0]} · {admin}{" "}
                    {t("billing profiles", "profiluri de plată")}
                  </p>
                </>
              )}
              <button className="primary" onClick={() => db.auth.signOut()}>
                {t("Sign out", "Deconectare")}
              </button>
            </>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const { error } = await db.auth.signInWithOtp({
                  email: String(new FormData(e.currentTarget).get("email")),
                });
                note(
                  error
                    ? error.message
                    : t("Check your email.", "Verifică e-mailul."),
                );
              }}
            >
              <input type="email" name="email" placeholder="Email" required />
              <button className="primary">
                {t("Send sign-in link", "Trimite link")}
              </button>
            </form>
          ))}
        <p role="status">{msg}</p>
      </dialog>
    </>
  );
}
