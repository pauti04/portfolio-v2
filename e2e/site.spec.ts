import { test, expect } from "@playwright/test";

// ---------------------------------------------------------------------------
// Smoke suite for the site.
//
// The acceptance contract, in order of the page:
//   1. the opening screen answers who / what / when with no interaction and no
//      JavaScript at all — name, "December 2026", GitHub, resume, email;
//   2. the three chapters exist by id and carry their city names;
//   3. the distance markers render their real figures (362 / 8,720 / 9,083);
//   4. every project stop on the route exists by id with a run control;
//   5. /cv carries education and experience, and both writeups render.
//
// Numbers are asserted against the screen-reader copies of the markers, which
// are rendered at their final value and never touched by the count-up — the
// assertion is therefore identical with motion on, off, or absent.
// ---------------------------------------------------------------------------

/** Route order, including the companion stop that shares ChainCheck's core. */
const STOP_IDS = [
  "stop-reflight",
  "stop-chaincheck",
  "stop-chaincheck-action",
  "stop-bourse",
  "stop-netpulse",
  "stop-costdna",
  "stop-dispatch",
  "stop-rasoibot",
] as const;

const CHAPTERS = [
  { id: "chapter-pune", city: "Pune" },
  { id: "chapter-manipal", city: "Manipal" },
  { id: "chapter-charlotte", city: "Charlotte" },
] as const;

test.describe("the opening screen — answered before you touch anything", () => {
  test.use({ javaScriptEnabled: false });

  test("who, what and when are in the static markup", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Parth/);

    // who
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Parth Auti",
    );

    // what — the work leads, above the fold
    const opening = page.locator("header").first();
    await expect(opening).toContainText("Eight systems");

    // when — the availability answer, no scrolling, no animation
    await expect(opening).toContainText("December 2026");
  });

  test("the journey is one section, not the whole page", async ({ page }) => {
    await page.goto("/");
    // the work comes first in the document, the road here follows it
    const work = page.locator("#work");
    const journey = page.locator("#journey");
    await expect(work).toHaveCount(1);
    await expect(journey).toHaveCount(1);
    await expect(journey).toContainText("9,083 miles");
    // the route line exists, and only inside the journey section
    await expect(journey.locator(".route-spine")).toHaveCount(1);
    await expect(page.locator(".route-spine")).toHaveCount(1);
    // every project stop sits in the work section, none inside the journey
    await expect(work.locator("article[id^='stop-']")).toHaveCount(8);
    await expect(journey.locator("article[id^='stop-']")).toHaveCount(0);
  });

  test("GitHub, resume and email links are present without interaction", async ({
    page,
  }) => {
    await page.goto("/");
    const nav = page.locator("header").first().getByRole("navigation").first();

    await expect(nav.getByRole("link", { name: /github\.com\/pauti04/ })).toHaveAttribute(
      "href",
      /github\.com\/pauti04/,
    );
    await expect(nav.getByRole("link", { name: /parth\.auti@gmail\.com/ })).toHaveAttribute(
      "href",
      "mailto:parth.auti@gmail.com",
    );
    // the resume lives at /cv
    await expect(nav.getByRole("link", { name: /^cv$/i })).toHaveAttribute(
      "href",
      /\/cv/,
    );
  });
});

test.describe("the route", () => {
  test("all three chapters exist by id and name their city", async ({ page }) => {
    await page.goto("/");
    for (const { id, city } of CHAPTERS) {
      const chapter = page.locator(`#${id}`);
      await expect(chapter).toHaveCount(1);
      await expect(chapter.getByRole("heading", { level: 2 }).first()).toContainText(
        city,
      );
    }
  });

  test("the distance markers carry the real mileage", async ({ page }) => {
    await page.goto("/");
    // Pune → Manipal, Manipal → Charlotte, and the total in the opening line.
    for (const miles of ["362 miles", "8,720 miles", "9,083 miles"]) {
      await expect(page.getByText(miles, { exact: true }).first()).toBeAttached();
    }
  });

  test("every project stop renders with a run control", async ({ page }) => {
    await page.goto("/");
    for (const id of STOP_IDS) {
      const stop = page.locator(`#${id}`);
      await expect(stop).toHaveCount(1);
      await stop.scrollIntoViewIfNeeded();
      await expect(stop.getByRole("button", { name: /run/i }).first()).toBeVisible();
      await expect(stop.locator(".provenance").first()).toHaveText(
        /live|recorded|verified at build/,
      );
    }
  });

  test("the arrival section ends on December 2026 and one control for all of them", async ({
    page,
  }) => {
    await page.goto("/");
    const arrival = page.locator("#arrival");
    await expect(arrival).toHaveCount(1);
    await arrival.scrollIntoViewIfNeeded();
    await expect(arrival).toContainText("December 2026");
    await expect(
      arrival.getByRole("button", { name: /run all/i }),
    ).toBeVisible();
  });
});

test.describe("routes", () => {
  test("/cv renders education and experience", async ({ page }) => {
    await page.goto("/cv");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Parth Auti",
    );
    await expect(page.getByRole("heading", { name: "Education" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Experience" })).toBeVisible();
    await expect(
      page.getByText("University of North Carolina at Charlotte").first(),
    ).toBeVisible();
    // the audited job title, never inflated
    await expect(
      page.getByText("Software Engineering Intern").first(),
    ).toBeVisible();
  });

  for (const [slug, title] of [
    ["bourse-group-commit", /8,000 times longer/],
    ["costdna-label-leakage", /97% to 6\.9%/],
    ["chaincheck-nli-prefilter", /19× faster/],
    ["fifteen-green-runs", /sunday/i],
    ["netpulse-rpki-lookup", /33 dictionary lookups/],
  ] as const) {
    test(`/writing/${slug} renders and is listed`, async ({ page }) => {
      await page.goto("/writing");
      await expect(page.locator(`main a[href*="/writing/${slug}"]`).first()).toBeVisible();
      await page.goto(`/writing/${slug}`);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(title);
    });
  }

  test("the project index jumps to each project", async ({ page }) => {
    await page.goto("/");
    const links = page.getByRole("navigation", { name: "Projects" }).getByRole("link");
    await expect(links).toHaveCount(8);
    for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) {
      await expect(page.locator(href)).toHaveCount(1);
    }
    await links.filter({ hasText: "NetPulse" }).click();
    await expect(page.locator("#stop-netpulse")).toBeInViewport();
  });

  test("project cards link to their write-up, and posts lead to the next", async ({ page }) => {
    await page.goto("/");
    await page.locator("#stop-bourse").getByRole("link", { name: "Read the write-up" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/8,000 times longer/);
    await page.getByRole("link", { name: /^Next post/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/97% to 6\.9%/);
  });

  test("the old NetPulse address forwards to the corrected post", async ({ page }) => {
    await page.goto("/writing/netpulse-rpki-trie");
    await page.waitForURL(/netpulse-rpki-lookup/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/33 dictionary lookups/);
  });

  test("/proof lists every number with a link to its source", async ({ page }) => {
    await page.goto("/proof");
    const rows = page.locator("section[id] li");
    const n = await rows.count();
    expect(n).toBeGreaterThan(25);
    await expect(page.locator("header")).toContainText(`${n} project numbers`);
    for (let i = 0; i < n; i++) {
      await expect(rows.nth(i).getByRole("link")).toHaveAttribute("href", /^https:\/\//);
    }
  });
});

test.describe("the homepage extras", () => {
  test("experience comes before the projects, and the receipts are dated", async ({ page }) => {
    await page.goto("/");
    const experience = page.locator("section[aria-labelledby='experience-title']");
    for (const text of ["T-Infosystem", "CharmLab", "AV Technician", "B.S. in Computer Science", "64 to 87%"]) {
      await expect(experience).toContainText(text);
    }
    expect(
      await experience.evaluate((e) =>
        Boolean(e.compareDocumentPosition(document.getElementById("work")!) & Node.DOCUMENT_POSITION_FOLLOWING),
      ),
    ).toBe(true);
    await expect(page.locator("#receipts tbody tr")).toHaveCount(8);
    await expect(page.locator("#receipts time")).toHaveText(/^\d{4}-\d\d-\d\d$/);
  });

  test("the copy button copies the address and says so", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");
    const arrival = page.locator("#arrival");
    await arrival.getByRole("button", { name: "Copy the address" }).click();
    await expect(arrival.getByRole("status")).toHaveText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("parth.auti@gmail.com");
  });

  test("on a phone a demo opens when asked, and is never cut off elsewhere", async ({ page, browser }) => {
    const clipped = (p: import("@playwright/test").Page, id: string) =>
      p.locator(`#stop-${id} .demo-body`).evaluate((e) => e.scrollHeight - e.clientHeight > 8);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    expect(await clipped(page, "dispatch")).toBe(true);
    await page.locator("#stop-dispatch").getByRole("button", { name: "Show the whole demo" }).click();
    expect(await clipped(page, "dispatch")).toBe(false);
    // Run it opens the rest too, and leaves the other demos alone
    await page.locator("#stop-rasoibot").getByRole("button", { name: /^Run the RasoiBot/ }).click();
    expect(await clipped(page, "rasoibot")).toBe(false);
    expect(await clipped(page, "bourse")).toBe(true);

    await page.setViewportSize({ width: 1280, height: 800 });
    expect(await clipped(page, "bourse")).toBe(false);

    const plain = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
    const noScript = await plain.newPage();
    await noScript.goto("/");
    expect(await clipped(noScript, "bourse")).toBe(false);
    await plain.close();
  });

  test("the NetPulse panel says its first rows are a recording", async ({ page }) => {
    await page.goto("/");
    const demo = page.locator("#stop-netpulse");
    await expect(demo).toContainText(/Six announcements, recorded \d{4}-\d\d-\d\d/);
    await expect(demo.locator(".bgp-row")).toHaveCount(6);
  });
});

test.describe("sharing", () => {
  const meta = (page: import("@playwright/test").Page, name: string) =>
    page.locator(`meta[property="${name}"], meta[name="${name}"]`).getAttribute("content");

  test("every post is shared under its own title, with its own picture", async ({ page, request }) => {
    await page.goto("/writing");
    const posts = await page.locator(".post-row a").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
    expect(posts.length).toBeGreaterThanOrEqual(5);
    for (const href of posts) {
      await page.goto(href);
      const title = await page.getByRole("heading", { level: 1 }).innerText();
      expect(await meta(page, "og:title")).toBe(title);
      expect(await meta(page, "twitter:title")).toBe(title);
      const image = new URL((await meta(page, "og:image"))!);
      expect(image.pathname).toBe(`${href.replace(/\/$/, "")}/opengraph-image.png`);
      const res = await request.get(image.pathname);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toBe("image/png");
    }
  });

  test("the feed lists every post, and the homepage names its person", async ({ page, request }) => {
    const feed = await (await request.get("/feed.xml")).text();
    expect(feed.match(/<item>/g)!.length).toBeGreaterThanOrEqual(5);
    await page.goto("/");
    const person = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
    expect(person["@type"]).toBe("Person");
    expect(person.name).toBe("Parth Auti");
  });
});

test.describe("the globe", () => {
  const route = (page: import("@playwright/test").Page, scope: string) =>
    page.locator(`${scope} .globe-route`).getAttribute("d");

  test("the route is drawn without JavaScript", async ({ browser }) => {
    const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
    await page.goto("/");
    expect((await route(page, "header"))!.length).toBeGreaterThan(200);
    await page.context().close();
  });

  test("a city button turns it there, and pressing again turns it back", async ({ page }) => {
    await page.goto("/");
    const before = await route(page, "header");
    const city = page.getByRole("button", { name: "Charlotte", exact: true });
    await city.click();
    await expect(city).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("header")).toContainText("Charlotte, North Carolina, USA");
    await expect.poll(() => route(page, "header")).not.toBe(before);
    await city.click();
    await expect(city).toHaveAttribute("aria-pressed", "false");
    await expect.poll(() => route(page, "header")).toBe(before);
  });

  test("the one beside the journey follows the page down, and keeps still on request", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const jump = (id: string) =>
      page.evaluate(
        (i) => document.getElementById(i)!.scrollIntoView({ block: "start", behavior: "instant" }),
        id,
      );
    await page.goto("/");
    await jump("chapter-pune");
    await expect.poll(() => route(page, "#journey")).toBe("");
    await jump("chapter-charlotte");
    await expect.poll(async () => (await route(page, "#journey"))!.length).toBeGreaterThan(200);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    const still = await route(page, "#journey");
    await jump("chapter-pune");
    await page.waitForTimeout(300);
    expect(await route(page, "#journey")).toBe(still);
  });
});

test("a post opens from the homepage list and the nav brings you back", async ({ page }) => {
  await page.goto("/");
  await page.locator(".post-row").first().scrollIntoViewIfNeeded();
  const newest = page.locator(".post-row a").first();
  const href = (await newest.getAttribute("href"))!;
  await newest.click();
  await expect(page).toHaveURL(new RegExp(href), { timeout: 8000 });
  await expect(page.locator(".post-title")).toBeVisible();
  await page.getByRole("navigation", { name: "Site" }).getByRole("link", { name: /home/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Parth Auti");
});

test("nothing runs off the side at in-between widths", async ({ page }) => {
  await page.goto("/");
  // 305 is a 320px window with a scrollbar in it, which is as narrow as it gets
  for (const width of [305, 320, 340, 360, 375, 390, 400, 414, 640, 767, 768, 900, 975, 1023, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    const [page_, nav] = await page.evaluate(() => {
      const bar = document.querySelector(".site-nav")!;
      const doc = document.documentElement;
      const button = bar.querySelector(".nav-cta")!.getBoundingClientRect();
      const past = Math.max(0, Math.ceil(button.right - bar.getBoundingClientRect().right));
      return [doc.scrollWidth - doc.clientWidth, bar.scrollWidth - bar.clientWidth + past];
    });
    expect([width, page_, nav]).toEqual([width, 0, 0]);
  }
});

test("a project's name never runs into the picture beside it", async ({ page }) => {
  await page.goto("/");
  for (const width of [900, 1024, 1100, 1200, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const clashes = await page.evaluate(() =>
      [...document.querySelectorAll(".plate-head")].flatMap((head) => {
        const name = document.createRange();
        name.selectNodeContents(head.querySelector(".plate-name")!);
        const a = name.getBoundingClientRect();
        const b = head.querySelector(".plate-picture")!.getBoundingClientRect();
        const apart = a.right <= b.left || a.bottom <= b.top;
        return apart ? [] : [head.querySelector(".plate-name")!.textContent];
      }),
    );
    expect([width, clashes]).toEqual([width, []]);
  }
});

test.describe("small screens", () => {
  for (const path of [
    "/",
    "/cv",
    "/proof",
    "/writing",
    "/writing/bourse-group-commit",
    "/writing/costdna-label-leakage",
    "/writing/chaincheck-nli-prefilter",
    "/writing/fifteen-green-runs",
    "/writing/netpulse-rpki-lookup",
  ]) {
    test(`${path} doesn't scroll sideways at 360px`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    });
  }
});
