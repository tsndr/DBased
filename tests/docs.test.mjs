import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DOCS_DIR = path.join(ROOT_DIR, "docs");

const require = createRequire(import.meta.url);
const {
  escapeHtml,
  filterRows,
  createWorkbenchStore,
  runMockSql,
  generateReorderSql,
  filterCommands,
  DEFAULT_WORKBENCH_DATA,
  VIEWS,
  VIEW_ORDER,
  PALETTE_COMMANDS,
} = require(path.join(DOCS_DIR, "script.js"));

describe("escapeHtml", () => {
  it("escapes all HTML special characters", () => {
    assert.equal(escapeHtml(`& < > " '`), "&amp; &lt; &gt; &quot; &#39;");
  });

  it("neutralizes XSS payloads", () => {
    assert.equal(
      escapeHtml('<script>alert("x")</script>'),
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"
    );
  });

  it("handles null, undefined, and numeric inputs safely", () => {
    assert.equal(escapeHtml(null), "");
    assert.equal(escapeHtml(undefined), "");
    assert.equal(escapeHtml(0), "0");
    assert.equal(escapeHtml(42.5), "42.5");
  });
});

describe("filterRows", () => {
  const orders = DEFAULT_WORKBENCH_DATA.orders;

  it("returns all rows for empty, whitespace, or nullish queries", () => {
    assert.equal(filterRows(orders, "").length, orders.length);
    assert.equal(filterRows(orders, "   \t\n  ").length, orders.length);
    assert.equal(filterRows(orders, null).length, orders.length);
    assert.equal(filterRows(orders, undefined).length, orders.length);
    assert.notEqual(filterRows(orders, ""), orders);
  });

  it("performs case-insensitive full-row search including nested JSONB metadata", () => {
    const dhlRows = filterRows(orders, "dhl");
    assert.deepEqual(
      dhlRows.map((r) => r.id),
      [10482, 10485]
    );

    const recipientRows = filterRows(orders, "CLARA LINDQVIST");
    assert.deepEqual(
      recipientRows.map((r) => r.id),
      [10482, 10485]
    );

    const customRows = [
      { id: 1, metadata: { provider: "stripe", coupon: "SPRING26", carrier: "DHL" } },
      { id: 2, metadata: { provider: "adyen", coupon: "WINTER25", carrier: "UPS" } },
    ];
    assert.deepEqual(filterRows(customRows, "stripe").map((r) => r.id), [1]);
    assert.deepEqual(filterRows(customRows, "SPRING26").map((r) => r.id), [1]);
    assert.deepEqual(filterRows(customRows, "spring26").map((r) => r.id), [1]);
    assert.deepEqual(filterRows(customRows, "DHL").map((r) => r.id), [1]);
  });

  it("supports SQL WHERE comparison operators (=, !=, <>, >, >=, <, <=)", () => {
    assert.deepEqual(
      filterRows(orders, "WHERE status = 'shipped'").map((r) => r.id),
      [10483]
    );
    assert.deepEqual(
      filterRows(orders, "WHERE status != 'delivered'").map((r) => r.id),
      [10483, 10484, 10485, 10487]
    );
    assert.deepEqual(
      filterRows(orders, "WHERE status <> 'refunded'").map((r) => r.id),
      [10482, 10483, 10484, 10485, 10486]
    );
    assert.deepEqual(
      filterRows(orders, "WHERE total_amount > 312.75").map((r) => r.id),
      [10482, 10484]
    );
    assert.deepEqual(
      filterRows(orders, "WHERE total_amount >= 312.75").map((r) => r.id),
      [10482, 10484, 10486]
    );
    assert.deepEqual(
      filterRows(orders, "WHERE total_amount < 189.5").map((r) => r.id),
      [10485, 10487]
    );
    assert.deepEqual(
      filterRows(orders, "WHERE total_amount <= 189.5").map((r) => r.id),
      [10483, 10485, 10487]
    );
  });

  it("supports LIKE, ILIKE, IN, NOT IN, IS NULL, and IS NOT NULL", () => {
    assert.deepEqual(
      filterRows(orders, "WHERE order_number LIKE 'ORD-2025-1048%'").length,
      orders.length
    );
    assert.deepEqual(
      filterRows(orders, "WHERE status ILIKE '%ED'").map((r) => r.id),
      [10482, 10483, 10486, 10487]
    );
    assert.deepEqual(
      filterRows(orders, "WHERE status IN ('pending', 'processing')").map((r) => r.id),
      [10484, 10485]
    );
    assert.deepEqual(
      filterRows(orders, "WHERE customer_id NOT IN (401, 405)").map((r) => r.id),
      [10483, 10484, 10486]
    );

    const nullableRows = [
      { id: 1, note: null },
      { id: 2, note: "urgent" },
      { id: 3, note: undefined },
    ];
    assert.deepEqual(
      filterRows(nullableRows, "WHERE note IS NULL").map((r) => r.id),
      [1, 3]
    );
    assert.deepEqual(
      filterRows(nullableRows, "WHERE note IS NOT NULL").map((r) => r.id),
      [2]
    );
  });

  it("evaluates compound AND predicates including quoted strings with spaces and AND", () => {
    const res = filterRows(
      orders,
      "WHERE customer_id = 401 AND total_amount > 200 AND status = 'delivered'"
    );
    assert.deepEqual(res.map((r) => r.id), [10482]);

    const quotedAndRows = [
      { id: 1, label: "Salt AND Pepper", score: 20 },
      { id: 2, label: "Salt AND Pepper", score: 5 },
      { id: 3, label: "Sugar", score: 20 },
    ];
    assert.deepEqual(
      filterRows(
        quotedAndRows,
        "WHERE label = 'Salt AND Pepper' AND score >= 10"
      ).map((r) => r.id),
      [1]
    );
  });

  it("distinguishes numeric comparisons from quoted string comparisons", () => {
    const numericMatches = filterRows(orders, "WHERE total_amount > 90");
    assert.deepEqual(
      numericMatches.map((r) => r.id),
      [10482, 10483, 10484, 10485, 10486]
    );

    // Lexicographical comparison: "89" > "429" whereas numerically 89 < 429
    const stringMatches = filterRows(orders, "WHERE total_amount > '429'");
    assert.deepEqual(
      stringMatches.map((r) => r.id),
      [10484, 10487]
    );
  });
});

describe("createWorkbenchStore", () => {
  it("deep-clones initial data without mutating DEFAULT_WORKBENCH_DATA", () => {
    const originalStatus = DEFAULT_WORKBENCH_DATA.orders[0].status;
    const originalCarrier = DEFAULT_WORKBENCH_DATA.orders[0].metadata.carrier;

    const store = createWorkbenchStore();
    store.tables.orders[0].status = "mutated";
    store.tables.orders[0].metadata.carrier = "Mutated Carrier";

    assert.equal(DEFAULT_WORKBENCH_DATA.orders[0].status, originalStatus);
    assert.equal(DEFAULT_WORKBENCH_DATA.orders[0].metadata.carrier, originalCarrier);
  });

  it("stages edits, tracks dirtyCount, and clears dirty state on revert", () => {
    const store = createWorkbenchStore();
    assert.equal(store.dirtyCount(), 0);
    assert.equal(store.isDirty("orders", 10482, "status"), false);

    assert.equal(store.stageEdit("orders", 10482, "status", "shipped"), true);
    assert.equal(store.isDirty("orders", 10482, "status"), true);
    assert.equal(store.dirtyCount(), 1);
    assert.equal(store.getCellValue("orders", 10482, "status"), "shipped");

    // Numeric string staging converts to number
    assert.equal(store.stageEdit("orders", 10482, "total_amount", "510.25"), true);
    assert.equal(store.dirtyCount(), 2);
    assert.equal(store.getCellValue("orders", 10482, "total_amount"), 510.25);

    // Invalid JSONB edit is rejected cleanly
    assert.equal(store.stageEdit("orders", 10482, "metadata", "{bad json"), false);
    assert.equal(store.dirtyCount(), 2);

    // Reverting back to original values clears dirty state
    assert.equal(store.stageEdit("orders", 10482, "status", "delivered"), true);
    assert.equal(store.isDirty("orders", 10482, "status"), false);
    assert.equal(store.dirtyCount(), 1);

    assert.equal(store.stageEdit("orders", 10482, "total_amount", "429"), true);
    assert.equal(store.isDirty("orders", 10482, "total_amount"), false);
    assert.equal(store.dirtyCount(), 0);
  });

  it("commits staged changes atomically and generates SQL preview", () => {
    const store = createWorkbenchStore();
    assert.deepEqual(store.commit(), { committedCount: 0, sqlPreview: "" });

    store.stageEdit("orders", 10482, "status", "shipped");
    store.stageEdit("orders", 10482, "total_amount", 500);
    store.stageEdit("customers", 401, "tier", "vip");

    const result = store.commit();
    assert.equal(result.committedCount, 3);
    assert.equal(store.dirtyCount(), 0);
    assert.equal(store.isDirty("orders", 10482, "status"), false);
    assert.ok(result.sqlPreview.startsWith("BEGIN;\n"));
    assert.ok(result.sqlPreview.endsWith("\nCOMMIT;"));
    assert.match(result.sqlPreview, /UPDATE orders SET .* WHERE id = 10482;/);
    assert.match(result.sqlPreview, /UPDATE customers SET tier = 'vip' WHERE id = 401;/);

    const updatedOrder = store.tables.orders.find((o) => o.id === 10482);
    assert.equal(updatedOrder.status, "shipped");
    assert.equal(updatedOrder.total_amount, 500);
    assert.equal(
      store.tables.customers.find((c) => c.id === 401).tier,
      "vip"
    );
  });

  it("manages FK navigation history (jumpTo, back, forward, branch truncation)", () => {
    const store = createWorkbenchStore();
    assert.equal(store.activeTable, "orders");
    assert.equal(store.canBack, false);
    assert.equal(store.canForward, false);

    const jump1 = store.jumpTo("customers", 401);
    assert.deepEqual(jump1, { table: "customers", filterRowId: 401 });
    assert.equal(store.activeTable, "customers");
    assert.equal(store.canBack, true);
    assert.equal(store.canForward, false);

    const backEntry = store.back();
    assert.deepEqual(backEntry, { table: "orders", filterRowId: null });
    assert.equal(store.activeTable, "orders");
    assert.equal(store.canBack, false);
    assert.equal(store.canForward, true);

    const fwdEntry = store.forward();
    assert.deepEqual(fwdEntry, { table: "customers", filterRowId: 401 });
    assert.equal(store.activeTable, "customers");
    assert.equal(store.canBack, true);
    assert.equal(store.canForward, false);

    // Jumping after back truncates forward history
    store.back();
    assert.equal(store.canForward, true);
    store.jumpTo("customers", 402);
    assert.equal(store.canForward, false);
    assert.equal(store.history.length, 2);
    assert.deepEqual(store.currentEntry, { table: "customers", filterRowId: 402 });
  });

  it("resets dataset, dirty cells, and navigation history", () => {
    const store = createWorkbenchStore();
    store.stageEdit("orders", 10482, "status", "refunded");
    store.commit();
    store.stageEdit("orders", 10483, "total_amount", 999);
    store.jumpTo("customers", 401);

    store.reset();

    assert.equal(store.activeTable, "orders");
    assert.equal(store.dirtyCount(), 0);
    assert.equal(store.canBack, false);
    assert.equal(store.canForward, false);
    assert.equal(store.history.length, 1);
    assert.equal(store.tables.orders.find((o) => o.id === 10482).status, "delivered");
    assert.equal(store.tables.orders.find((o) => o.id === 10483).total_amount, 189.5);
  });
});

describe("runMockSql", () => {
  const ltvQuery = `
    -- Customer LTV query
    SELECT c.full_name, c.email, COUNT(o.id) AS orders_count, SUM(o.total_amount) AS lifetime_value_eur
    FROM customers c
    JOIN orders o ON o.customer_id = c.id
    WHERE o.status != 'refunded'
    GROUP BY c.id, c.full_name, c.email
    ORDER BY lifetime_value_eur DESC;
  `;

  it("computes accurate LTV JOIN + GROUP BY results and reflects committed store edits", () => {
    const store = createWorkbenchStore();
    const initial = runMockSql(ltvQuery, store.tables);
    assert.equal(initial.error, null);
    assert.deepEqual(initial.columns, [
      "full_name",
      "email",
      "orders_count",
      "lifetime_value_eur",
    ]);
    assert.equal(initial.rows.length, 4);

    assert.equal(initial.rows[0].full_name, "Elena Rostova");
    assert.equal(initial.rows[0].orders_count, 1);
    assert.equal(initial.rows[0].lifetime_value_eur, 649.9);

    assert.equal(initial.rows[1].full_name, "Clara Lindqvist");
    assert.equal(initial.rows[1].orders_count, 2);
    assert.equal(initial.rows[1].lifetime_value_eur, 553);

    // Stage and commit an edit to order 10482 (+200 EUR) and un-refund 10487
    store.stageEdit("orders", 10482, "total_amount", 629);
    store.stageEdit("orders", 10487, "status", "delivered");
    store.commit();

    const updated = runMockSql(ltvQuery, store.tables);
    assert.equal(updated.error, null);
    assert.equal(updated.rows.length, 5);
    assert.equal(updated.rows[0].full_name, "Clara Lindqvist");
    assert.equal(updated.rows[0].orders_count, 2);
    assert.equal(updated.rows[0].lifetime_value_eur, 753);
    assert.equal(
      updated.rows.find((r) => r.full_name === "Sofia Rossi").lifetime_value_eur,
      89
    );
  });

  it("executes SELECT ... FROM orders WHERE ... ORDER BY ... DESC LIMIT ...", () => {
    const res = runMockSql(
      "SELECT id, order_number, status, total_amount FROM orders WHERE total_amount > 200 ORDER BY total_amount DESC LIMIT 2",
      DEFAULT_WORKBENCH_DATA
    );
    assert.equal(res.error, null);
    assert.deepEqual(res.columns, ["id", "order_number", "status", "total_amount"]);
    assert.deepEqual(
      res.rows.map((r) => r.id),
      [10484, 10482]
    );
  });

  it("executes SELECT ... FROM customers WHERE ...", () => {
    const res = runMockSql(
      "SELECT id, full_name, country_code, tier FROM customers WHERE tier = 'enterprise' ORDER BY id ASC;",
      DEFAULT_WORKBENCH_DATA
    );
    assert.equal(res.error, null);
    assert.deepEqual(
      res.rows.map((r) => r.full_name),
      ["Clara Lindqvist", "Elena Rostova"]
    );
  });

  it("returns clean { error } without throwing for empty, invalid, or unsupported SQL", () => {
    const badQueries = [
      "",
      "   -- comment only",
      "DELETE FROM orders WHERE id = 10482;",
      "DROP TABLE customers;",
      "SELECT * FROM nonexistent_table;",
      "SELECT FROM orders;",
      "SELECT * FROM orders WHERE totally invalid syntax;",
    ];
    for (const sql of badQueries) {
      const res = runMockSql(sql, DEFAULT_WORKBENCH_DATA);
      assert.equal(typeof res.error, "string", `Expected error string for: ${sql}`);
      assert.ok(res.error.length > 0);
      assert.deepEqual(res.rows, []);
    }
  });
});

describe("generateReorderSql", () => {
  const orderedCols = ["total_amount", "status", "order_number"];

  it("produces MySQL ALTER TABLE orders MODIFY COLUMN statements in order", () => {
    const sql = generateReorderSql("mysql", orderedCols);
    const lines = sql.split("\n");
    assert.equal(lines.length, 3);
    assert.match(lines[0], /^ALTER TABLE orders MODIFY COLUMN total_amount .+ AFTER id;$/);
    assert.match(lines[1], /^ALTER TABLE orders MODIFY COLUMN status .+ AFTER total_amount;$/);
    assert.match(lines[2], /^ALTER TABLE orders MODIFY COLUMN order_number .+ AFTER status;$/);
  });

  it("produces PostgreSQL transactional rebuild preserving ordered columns", () => {
    const sql = generateReorderSql("pg", orderedCols);
    assert.ok(sql.startsWith("BEGIN;\n"));
    assert.ok(sql.endsWith("\nCOMMIT;"));
    assert.ok(sql.includes("CREATE TABLE orders__new ("));
    assert.ok(sql.includes("DROP TABLE orders;"));
    assert.ok(sql.includes("ALTER TABLE orders__new RENAME TO orders;"));

    const expectedColList =
      "id, total_amount, status, order_number, customer_id, currency, metadata";
    assert.ok(sql.includes(`INSERT INTO orders__new (${expectedColList})`));
    assert.ok(sql.includes(`SELECT ${expectedColList} FROM orders;`));

    const idxTotal = sql.indexOf("  total_amount ");
    const idxStatus = sql.indexOf("  status ");
    const idxOrderNum = sql.indexOf("  order_number ");
    assert.ok(idxTotal > 0 && idxTotal < idxStatus && idxStatus < idxOrderNum);
  });
});

describe("filterCommands", () => {
  it("strips leading colons and whitespace", () => {
    assert.equal(filterCommands(PALETTE_COMMANDS, "").length, PALETTE_COMMANDS.length);
    assert.equal(filterCommands(PALETTE_COMMANDS, "   ").length, PALETTE_COMMANDS.length);
    assert.equal(filterCommands(PALETTE_COMMANDS, ":::   ").length, PALETTE_COMMANDS.length);
    assert.equal(filterCommands(PALETTE_COMMANDS, ":   query  ")[0].cmd, ":query");
    assert.equal(filterCommands(PALETTE_COMMANDS, "  :query  ")[0].cmd, ":query");
    assert.equal(filterCommands(PALETTE_COMMANDS, "::demo")[0].cmd, ":demo");
    assert.equal(filterCommands(PALETTE_COMMANDS, "help")[0].cmd, ":help");
    assert.equal(filterCommands(PALETTE_COMMANDS, "  :?  ")[0].cmd, ":help");
  });

  it("ranks exact and prefix matches before substring and description matches", () => {
    const sample = [
      { cmd: ":other", aliases: [], desc: "Mentions alpha in description" },
      { cmd: ":myalpha", aliases: [], desc: "Substring match on name" },
      { cmd: ":alphabet", aliases: [], desc: "Prefix match on name" },
      { cmd: ":alpha", aliases: [], desc: "Exact match on name" },
    ];
    const ranked = filterCommands(sample, ":alpha");
    assert.deepEqual(
      ranked.map((c) => c.cmd),
      [":alpha", ":alphabet", ":myalpha", ":other"]
    );
  });

  it("matches commands and aliases (e.g. :ssh, :demo, :playground, :bastion)", () => {
    const sshHit = filterCommands(PALETTE_COMMANDS, ":ssh")[0];
    assert.equal(sshHit.cmd, ":ssh");
    assert.equal(sshHit.target, "connection");

    const bastionHit = filterCommands(PALETTE_COMMANDS, ":bastion")[0];
    assert.equal(bastionHit.cmd, ":ssh");
    assert.equal(bastionHit.target, "connection");

    const demoHit = filterCommands(PALETTE_COMMANDS, ":demo")[0];
    assert.equal(demoHit.cmd, ":demo");
    assert.equal(demoHit.target, "#playground");

    const playgroundHit = filterCommands(PALETTE_COMMANDS, ":playground")[0];
    assert.equal(playgroundHit.cmd, ":demo");
    assert.equal(playgroundHit.target, "#playground");
  });

  it("returns an empty array for non-matching queries", () => {
    assert.deepEqual(filterCommands(PALETTE_COMMANDS, ":zzzz_nonexistent_cmd"), []);
  });
});

describe("Static Site Integrity & Security", () => {
  const html = fs.readFileSync(path.join(DOCS_DIR, "index.html"), "utf8");
  const css = fs.readFileSync(path.join(DOCS_DIR, "style.css"), "utf8");
  const js = fs.readFileSync(path.join(DOCS_DIR, "script.js"), "utf8");

  it("includes all required static site files", () => {
    const required = [
      "index.html",
      "style.css",
      "script.js",
      ".nojekyll",
      "icon.svg",
    ];
    for (const file of required) {
      assert.equal(
        fs.existsSync(path.join(DOCS_DIR, file)),
        true,
        `Missing docs/${file}`
      );
    }
  });

  it("has every view image from VIEWS present in docs/assets/", () => {
    const viewKeys = Object.keys(VIEWS);
    assert.ok(viewKeys.length > 0);
    assert.deepEqual(viewKeys.sort(), [...VIEW_ORDER].sort());

    for (const key of viewKeys) {
      const src = VIEWS[key].src;
      assert.ok(src.startsWith("assets/"), `View ${key} src should be under assets/`);
      const fullPath = path.join(DOCS_DIR, src);
      assert.equal(fs.existsSync(fullPath), true, `Missing asset docs/${src}`);
    }
  });

  it("contains zero root-absolute local asset paths (href=\"/ or src=\"/) in docs/index.html", () => {
    const badMatches = html.match(/\b(?:href|src)=["']\/(?!\/)/gi) || [];
    assert.deepEqual(badMatches, []);
  });

  it("resolves every aria-controls and aria-labelledby target ID in docs/index.html", () => {
    const ids = new Set();
    const idRe = /\bid=["']([^"']+)["']/g;
    let m;
    while ((m = idRe.exec(html)) !== null) {
      ids.add(m[1]);
    }

    const ariaRe = /\b(?:aria-controls|aria-labelledby)=["']([^"']+)["']/g;
    let refCount = 0;
    while ((m = ariaRe.exec(html)) !== null) {
      const targets = m[1].trim().split(/\s+/).filter(Boolean);
      assert.ok(targets.length > 0);
      for (const targetId of targets) {
        refCount++;
        assert.equal(
          ids.has(targetId),
          true,
          `Missing ARIA target ID #${targetId} in docs/index.html`
        );
      }
    }
    assert.ok(refCount > 0, "Expected at least one aria-controls/aria-labelledby reference");
  });

  it("has zero duplicate id attributes in docs/index.html", () => {
    const seen = new Set();
    const duplicates = [];
    const idRe = /\bid=["']([^"']+)["']/g;
    let m;
    while ((m = idRe.exec(html)) !== null) {
      const id = m[1];
      if (seen.has(id)) duplicates.push(id);
      seen.add(id);
    }
    assert.deepEqual(duplicates, []);
  });

  it("contains zero unsafe DOM/code sinks in docs/script.js", () => {
    const forbidden = [
      "innerHTML",
      "outerHTML",
      "document.write",
      "eval(",
      "new Function",
    ];
    for (const token of forbidden) {
      assert.equal(
        js.includes(token),
        false,
        `Forbidden security token "${token}" found in docs/script.js`
      );
    }
  });

  it("has balanced braces, light theme tokens, and prefers-reduced-motion in docs/style.css", () => {
    const stripped = css
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "");

    let depth = 0;
    for (let i = 0; i < stripped.length; i++) {
      if (stripped[i] === "{") depth++;
      else if (stripped[i] === "}") {
        depth--;
        assert.ok(depth >= 0, "Unexpected closing brace in docs/style.css");
      }
    }
    assert.equal(depth, 0, "Unclosed brace(s) in docs/style.css");
    assert.ok(css.includes('[data-theme="light"]'), 'Missing [data-theme="light"] in docs/style.css');
    assert.ok(css.includes("prefers-reduced-motion"), "Missing prefers-reduced-motion in docs/style.css");
    for (const selector of [
      ".cmd-head",
      ".cmd-label",
      ".wb-json-pill",
      ".wb-chip",
      ".perf-fill--electron",
      ".schema-dialects",
      ".keycap-3d",
      ".palette-cmd",
      "--accent-text",
    ]) {
      assert.ok(css.includes(selector), `Missing critical CSS token/selector ${selector}`);
    }
  });
});
