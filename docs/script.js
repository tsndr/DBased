(function (globalScope) {
  "use strict";

  const DEFAULT_WORKBENCH_DATA = {
    orders: [
      {
        id: 10482,
        order_number: "ORD-2025-10482",
        customer_id: 401,
        status: "delivered",
        total_amount: 429.0,
        currency: "EUR",
        metadata: {
          recipient: "Clara Lindqvist",
          carrier: "DHL Express",
          priority: "express_24h",
          insured: true,
          warehouse: "DE-BER-02",
        },
      },
      {
        id: 10483,
        order_number: "ORD-2025-10483",
        customer_id: 402,
        status: "shipped",
        total_amount: 189.5,
        currency: "EUR",
        metadata: {
          recipient: "Marcus Vance",
          carrier: "UPS Standard",
          priority: "standard",
          insured: false,
          warehouse: "NL-AMS-01",
        },
      },
      {
        id: 10484,
        order_number: "ORD-2025-10484",
        customer_id: 403,
        status: "pending",
        total_amount: 649.9,
        currency: "EUR",
        metadata: {
          recipient: "Elena Rostova",
          carrier: "FedEx Priority",
          priority: "express_24h",
          insured: true,
          warehouse: "DE-FRA-01",
        },
      },
      {
        id: 10485,
        order_number: "ORD-2025-10485",
        customer_id: 401,
        status: "processing",
        total_amount: 124.0,
        currency: "EUR",
        metadata: {
          recipient: "Clara Lindqvist",
          carrier: "DHL Parcel",
          priority: "standard",
          insured: false,
          warehouse: "SE-STO-01",
        },
      },
      {
        id: 10486,
        order_number: "ORD-2025-10486",
        customer_id: 404,
        status: "delivered",
        total_amount: 312.75,
        currency: "EUR",
        metadata: {
          recipient: "Lukas Weber",
          carrier: "DPD Classic",
          priority: "standard",
          insured: true,
          warehouse: "DE-MUC-03",
        },
      },
      {
        id: 10487,
        order_number: "ORD-2025-10487",
        customer_id: 405,
        status: "refunded",
        total_amount: 89.0,
        currency: "EUR",
        metadata: {
          recipient: "Sofia Rossi",
          carrier: "Poste Italiane",
          priority: "economy",
          insured: false,
          refund_reason: "damaged_box",
        },
      },
    ],
    customers: [
      {
        id: 401,
        full_name: "Clara Lindqvist",
        email: "clara.lindqvist@nordicmail.se",
        country_code: "SE",
        tier: "enterprise",
      },
      {
        id: 402,
        full_name: "Marcus Vance",
        email: "m.vance@helio-labs.io",
        country_code: "GB",
        tier: "pro",
      },
      {
        id: 403,
        full_name: "Elena Rostova",
        email: "elena@rostova.studio",
        country_code: "DE",
        tier: "enterprise",
      },
      {
        id: 404,
        full_name: "Lukas Weber",
        email: "l.weber@alpenwerk.de",
        country_code: "DE",
        tier: "pro",
      },
      {
        id: 405,
        full_name: "Sofia Rossi",
        email: "sofia.rossi@verona.it",
        country_code: "IT",
        tier: "starter",
      },
    ],
  };

  const ORDER_STATUSES = [
    "delivered",
    "shipped",
    "pending",
    "processing",
    "refunded",
  ];

  const TABLE_COLUMN_META = {
    orders: {
      id: { badge: "PK" },
      order_number: { badge: "UNIQUE" },
      customer_id: { badge: "FK" },
      status: { badge: "ENUM" },
      total_amount: { badge: "NUM", editable: true, numeric: true },
      currency: { badge: "CHAR" },
      metadata: { badge: "JSONB" },
    },
    customers: {
      id: { badge: "PK" },
      full_name: { badge: "TEXT" },
      email: { badge: "TEXT", editable: true },
      country_code: { badge: "CHAR" },
      tier: { badge: "TEXT", editable: true },
    },
  };

  const SQL_PRESETS = {
    ltv:
      "-- Live customer lifetime value (reflects committed grid edits)\n" +
      "SELECT c.full_name, c.email, COUNT(o.id) AS orders_count, SUM(o.total_amount) AS lifetime_value_eur\n" +
      "FROM customers c\n" +
      "JOIN orders o ON o.customer_id = c.id\n" +
      "WHERE o.status != 'refunded'\n" +
      "GROUP BY c.id, c.full_name, c.email\n" +
      "ORDER BY lifetime_value_eur DESC;",
    pending:
      "-- Active fulfillment queue\n" +
      "SELECT id, order_number, customer_id, status, total_amount\n" +
      "FROM orders\n" +
      "WHERE status IN ('pending', 'processing')\n" +
      "ORDER BY total_amount DESC;",
    high:
      "-- High-value orders over 250 EUR\n" +
      "SELECT id, order_number, status, total_amount, currency\n" +
      "FROM orders\n" +
      "WHERE total_amount > 250\n" +
      "ORDER BY total_amount DESC\n" +
      "LIMIT 5;",
  };

  const VIEW_ORDER = [
    "content",
    "query",
    "structure",
    "relations",
    "users",
    "connection",
  ];

  const VIEWS = {
    content: {
      src: "assets/content.png",
      alt: "DBased Table Content View and Multiline JSONB Vim Editor",
      badge: "Content View",
      title: "Spreadsheet Data Grid, Inline ENUMs & Multiline JSONB Vim Inspector",
      desc: "Browse and filter rows at native speed, edit cells inline with native ENUM selectors and transactional batch commits, jump across foreign keys (>), and inspect JSONB payloads in a side-by-side GtkSourceView 5 Vim split.",
      chips: [
        { keys: ["Ctrl", "S"], label: "Commit batch" },
        { keys: [":w"], label: "Stage JSONB" },
        { keys: [":wq"], label: "Stage & close" },
        { keys: ["Alt", "←"], label: "FK jump back" },
      ],
      hotspots: [
        {
          x: 34,
          y: 31,
          label: "FK Quick-Jump >",
          detail:
            "Click > in any foreign-key cell to jump directly to the referenced parent row with full Alt+Left / Alt+Right history.",
        },
        {
          x: 49,
          y: 20,
          label: "Staged Dirty Cell + Commit",
          detail:
            "Inline cell and ENUM edits stage in amber until committed atomically inside a single transaction via Ctrl+S.",
        },
        {
          x: 84,
          y: 55,
          label: "Side JSONB Vim Split",
          detail:
            "Inspect and edit JSON, JSONB, XML, and TEXT columns in a side-by-side GtkSourceView 5 Vim editor.",
        },
      ],
    },
    query: {
      src: "assets/query.png",
      alt: "DBased SQL Query Editor in Vim Mode",
      badge: "Query View",
      title: "Vim-Powered SQL Query Editor",
      desc: "Write ad-hoc SQL in a syntax-highlighted GtkSourceView 5 buffer with full NORMAL, INSERT, VISUAL, and command-line Vim modes. Execute the entire buffer or only your active visual selection with sub-millisecond timing.",
      chips: [
        { keys: ["Ctrl", "Enter"], label: "Run SQL / selection" },
        { keys: [":r"], label: "Execute buffer" },
        { keys: [":w"], label: "Save .sql" },
        { keys: ["v"], label: "Visual selection" },
      ],
      hotspots: [
        {
          x: 52,
          y: 28,
          label: "Vim SQL Editor",
          detail:
            "Native GtkSourceView 5 SQL buffer with full modal Vim navigation, motions, and visual selection execution.",
        },
        {
          x: 92,
          y: 12,
          label: "Run :r Action",
          detail:
            "Trigger query execution via :r or Ctrl+Enter on an isolated Tokio worker pool so the UI never blocks.",
        },
        {
          x: 55,
          y: 74,
          label: "Sub-20ms Result Grid",
          detail:
            "Auto-fitted async result table with millisecond timing telemetry and instant column sorting.",
        },
      ],
    },
    structure: {
      src: "assets/structure.png",
      alt: "DBased Table Structure, Indexes, and Drag-and-Drop Column Reordering",
      badge: "Structure View",
      title: "Columns, Indexes & Drag-and-Drop Column Reordering",
      desc: "Inspect column types, nullability, primary keys, and defaults alongside a dedicated Indexes panel. Reorder columns by dragging—native ALTER TABLE on MySQL or a safe transactional rebuild on PostgreSQL.",
      chips: [
        { keys: ["Drag Row"], label: "Reorder column" },
        { keys: ["BTREE / GIN"], label: "Index management" },
        { keys: ["PostgreSQL"], label: "Transactional rebuild" },
      ],
      hotspots: [
        {
          x: 26,
          y: 33,
          label: "Drag-Reorder Columns",
          detail:
            "Drag any column row to reorder table structure—generates native MODIFY COLUMN on MySQL or transactional rebuild on PostgreSQL.",
        },
        {
          x: 48,
          y: 38,
          label: "ENUM & JSONB Types",
          detail:
            "Inspect and edit PostgreSQL ENUMs, JSONB defaults, nullability constraints, and primary key metadata.",
        },
        {
          x: 42,
          y: 76,
          label: "GIN & B-Tree Indexes",
          detail:
            "Dedicated Indexes list to inspect, create, and drop BTREE, GIN, UNIQUE, and HASH indexes.",
        },
      ],
    },
    relations: {
      src: "assets/relations.png",
      alt: "DBased Foreign Key Relations View",
      badge: "Relations View",
      title: "Foreign Key Constraints & Cascading Rules Editor",
      desc: "Inspect foreign-key constraints, local columns, referenced tables, and ON UPDATE / ON DELETE referential rules. Click any target table to jump straight to its schema.",
      chips: [
        { keys: ["Click Target"], label: "Jump to table" },
        { keys: ["Add Relation"], label: "Create FK constraint" },
        { keys: ["CASCADE"], label: "Referential actions" },
      ],
      hotspots: [
        {
          x: 55,
          y: 27,
          label: "Clickable Target Tables",
          detail:
            "Jump straight to any referenced parent table with a single click from the constraints overview.",
        },
        {
          x: 74,
          y: 27,
          label: "ON UPDATE / DELETE Rules",
          detail:
            "Review and configure NO ACTION, RESTRICT, CASCADE, and SET NULL referential integrity rules.",
        },
        {
          x: 91,
          y: 15,
          label: "Add Relation Dialog",
          detail:
            "Create new foreign-key constraints safely with guided column and target selectors.",
        },
      ],
    },
    users: {
      src: "assets/users.png",
      alt: "DBased Users and Per-Database Permissions View",
      badge: "Users & Perms",
      title: "Users, Roles & Per-Database Permissions",
      desc: "Manage PostgreSQL roles and MySQL/MariaDB accounts from one unified workspace. Create or drop users, rotate passwords, toggle Superuser and Login flags, and edit per-database ACL grants.",
      chips: [
        { keys: ["Grant Access"], label: "READ / WRITE / ALL" },
        { keys: ["Superuser"], label: "Role attribute switches" },
        { keys: ["PG & MySQL"], label: "Unified ACL matrix" },
      ],
      hotspots: [
        {
          x: 47,
          y: 32,
          label: "Roles & Superuser Flags",
          detail:
            "Create roles, rotate credentials, and toggle Superuser or Can Login attributes without hand-writing DDL.",
        },
        {
          x: 55,
          y: 74,
          label: "Per-DB ACL Matrix",
          detail:
            "Grant or revoke READ, READ + WRITE, or ALL PRIVILEGES per database in a single ACL view.",
        },
      ],
    },
    connection: {
      src: "assets/connection.png",
      alt: "DBased Connection Setup and SSH Bastion Tunneling",
      badge: "Connection Setup",
      title: "Bookmarks, Import/Export & Built-in SSH Bastion Tunneling",
      desc: "Organize PostgreSQL and MySQL bookmarks backed by your OS Secret Service keyring (oo7), share profiles via JSON import/export, and tunnel through SSH jump hosts using pure-Rust russh.",
      chips: [
        { keys: ["russh 0.49"], label: "Native SSH tunnel" },
        { keys: ["Ed25519 / RSA"], label: "Private key auth" },
        { keys: ["oo7 Keyring"], label: "Secret Service" },
      ],
      hotspots: [
        {
          x: 13,
          y: 27,
          label: "Multi-Engine Bookmarks",
          detail:
            "Switch between saved PostgreSQL and MySQL/MariaDB profiles with JSON import/export support.",
        },
        {
          x: 62,
          y: 56,
          label: "Native SSH Bastion Toggle",
          detail:
            "Route database traffic through encrypted SSH jump hosts directly in pure Rust—no external ssh -L shell needed.",
        },
        {
          x: 62,
          y: 76,
          label: "Private Key Auth",
          detail:
            "Authenticate via Ed25519/RSA private keys or keyring-stored passwords with zero plaintext credential leaks.",
        },
      ],
    },
  };

  const PALETTE_COMMANDS = [
    {
      cmd: ":demo",
      aliases: ["playground", "workbench", "sandbox"],
      desc: "Jump to the interactive Mini-Workbench playground",
      type: "section",
      target: "#playground",
    },
    {
      cmd: ":workspace",
      aliases: ["views", "screenshots", "deck"],
      desc: "Jump to the 6-view Libadwaita workspace showcase",
      type: "section",
      target: "#workspace",
    },
    {
      cmd: ":content",
      aliases: ["grid", "jsonb"],
      desc: "Inspect Content Grid & JSONB Vim Split view",
      type: "view",
      target: "content",
    },
    {
      cmd: ":query",
      aliases: ["sql"],
      desc: "Inspect SQL Query Editor (Vim) view",
      type: "view",
      target: "query",
    },
    {
      cmd: ":structure",
      aliases: ["schema", "indexes"],
      desc: "Inspect Table Structure, Indexes & Column Reorder view",
      type: "view",
      target: "structure",
    },
    {
      cmd: ":relations",
      aliases: ["fk", "foreign"],
      desc: "Inspect Foreign Key Relations view",
      type: "view",
      target: "relations",
    },
    {
      cmd: ":users",
      aliases: ["perms", "roles", "acl"],
      desc: "Inspect Users & Per-Database Permissions view",
      type: "view",
      target: "users",
    },
    {
      cmd: ":ssh",
      aliases: ["connection", "bastion", "tunnel"],
      desc: "Inspect Connection Setup & SSH Bastion Tunneling view",
      type: "view",
      target: "connection",
    },
    {
      cmd: ":arch",
      aliases: ["engineering", "architecture", "rust"],
      desc: "Jump to Rust & GTK4 Architecture section",
      type: "section",
      target: "#architecture",
    },
    {
      cmd: ":install",
      aliases: ["packages", "download"],
      desc: "Jump to Linux distribution packages & installation",
      type: "section",
      target: "#installation",
    },
    {
      cmd: ":archlinux",
      aliases: ["aur", "pacman"],
      desc: "Show Arch Linux AUR & .pkg.tar.zst install commands",
      type: "distro",
      target: "arch",
    },
    {
      cmd: ":debian",
      aliases: ["ubuntu", "deb", "apt"],
      desc: "Show Debian / Ubuntu .deb install commands",
      type: "distro",
      target: "debian",
    },
    {
      cmd: ":fedora",
      aliases: ["rhel", "rpm", "dnf"],
      desc: "Show Fedora / RHEL .rpm install commands",
      type: "distro",
      target: "fedora",
    },
    {
      cmd: ":flatpak",
      aliases: ["flathub"],
      desc: "Show Flatpak bundle install commands",
      type: "distro",
      target: "flatpak",
    },
    {
      cmd: ":shortcuts",
      aliases: ["keys", "keymaps", "vim"],
      desc: "Jump to interactive tactile shortcut deck",
      type: "section",
      target: "#shortcuts",
    },
    {
      cmd: ":help",
      aliases: ["?", "keys", "commands"],
      desc: "Jump to keyboard shortcuts & command reference",
      type: "section",
      target: "#shortcuts",
    },
    {
      cmd: ":theme",
      aliases: ["dark", "light"],
      desc: "Toggle Libadwaita dark / light theme (:light or :dark)",
      type: "theme",
    },
    {
      cmd: ":github",
      aliases: ["repo", "source"],
      desc: "Open tsndr/dbased repository on GitHub",
      type: "external",
      target: "https://github.com/tsndr/dbased",
    },
    {
      cmd: ":releases",
      aliases: ["latest"],
      desc: "Open latest GitHub Releases packages",
      type: "external",
      target: "https://github.com/tsndr/dbased/releases/latest",
    },
    {
      cmd: ":q",
      aliases: ["quit", "close", "exit"],
      desc: "Close command palette",
      type: "close",
    },
  ];

  /* ============================================================
     PURE TESTABLE LOGIC
     ============================================================ */

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function stripQuotes(raw) {
    const trimmed = raw.trim();
    if (trimmed.length >= 2) {
      const first = trimmed[0];
      const last = trimmed[trimmed.length - 1];
      if ((first === "'" && last === "'") || (first === '"' && last === '"')) {
        return {
          quoted: true,
          value: trimmed.slice(1, -1).replace(/''/g, "'").replace(/""/g, '"'),
        };
      }
    }
    return { quoted: false, value: trimmed };
  }

  function splitSqlAnd(expr) {
    const parts = [];
    let current = "";
    let quote = null;
    let depth = 0;

    for (let i = 0; i < expr.length; i++) {
      const ch = expr[i];
      if (quote) {
        current += ch;
        if (ch === quote) {
          if (expr[i + 1] === quote) {
            current += expr[++i];
          } else {
            quote = null;
          }
        }
        continue;
      }
      if (ch === "'" || ch === '"') {
        quote = ch;
        current += ch;
        continue;
      }
      if (ch === "(") {
        depth++;
        current += ch;
        continue;
      }
      if (ch === ")") {
        depth = Math.max(0, depth - 1);
        current += ch;
        continue;
      }
      if (depth === 0 && /\s/i.test(ch)) {
        const rest = expr.slice(i);
        const m = rest.match(/^\s+AND\s+/i);
        if (m) {
          parts.push(current.trim());
          current = "";
          i += m[0].length - 1;
          continue;
        }
      }
      current += ch;
    }
    if (current.trim()) parts.push(current.trim());
    return parts;
  }

  function resolveRowField(row, rawCol) {
    if (!row || typeof row !== "object") return undefined;
    if (Object.prototype.hasOwnProperty.call(row, rawCol)) return row[rawCol];
    const clean = rawCol.includes(".") ? rawCol.split(".").pop() : rawCol;
    if (Object.prototype.hasOwnProperty.call(row, clean)) return row[clean];
    const lower = clean.toLowerCase();
    const keys = Object.keys(row);
    for (let i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === lower) return row[keys[i]];
    }
    return undefined;
  }

  function toComparableString(val) {
    if (val === null || val === undefined) return "";
    if (typeof val === "object") return JSON.stringify(val);
    return String(val);
  }

  function isFiniteNumeric(val) {
    if (val === null || val === undefined || typeof val === "boolean") {
      return false;
    }
    if (typeof val === "number") return Number.isFinite(val);
    if (typeof val === "string") {
      const t = val.trim();
      return t !== "" && Number.isFinite(Number(t));
    }
    return false;
  }

  function buildLikeRegex(pattern) {
    const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regexBody = escaped.replace(/%/g, ".*").replace(/_/g, ".");
    return new RegExp("^" + regexBody + "$", "i");
  }

  function parseWhereClause(clause) {
    const trimmed = clause.trim();
    if (!trimmed) return null;

    const nullMatch = trimmed.match(
      /^([a-zA-Z_][a-zA-Z0-9_.]*)\s+IS\s+(NOT\s+)?NULL$/i
    );
    if (nullMatch) {
      return {
        col: nullMatch[1],
        op: nullMatch[2] ? "IS NOT NULL" : "IS NULL",
      };
    }

    const inMatch = trimmed.match(
      /^([a-zA-Z_][a-zA-Z0-9_.]*)\s+(NOT\s+)?IN\s*\((.+)\)$/i
    );
    if (inMatch) {
      const list = [];
      let cur = "";
      let q = null;
      const body = inMatch[3];
      for (let i = 0; i < body.length; i++) {
        const ch = body[i];
        if (q) {
          cur += ch;
          if (ch === q) q = null;
        } else if (ch === "'" || ch === '"') {
          q = ch;
          cur += ch;
        } else if (ch === ",") {
          list.push(stripQuotes(cur));
          cur = "";
        } else {
          cur += ch;
        }
      }
      if (cur.trim()) list.push(stripQuotes(cur));
      return {
        col: inMatch[1],
        op: inMatch[2] ? "NOT IN" : "IN",
        list: list,
      };
    }

    const binMatch = trimmed.match(
      /^([a-zA-Z_][a-zA-Z0-9_.]*)\s*(>=|<=|!=|<>|=|>|<|\bI?LIKE\b)\s*(.+)$/i
    );
    if (!binMatch) return null;

    const col = binMatch[1];
    const op = binMatch[2].toUpperCase();
    const parsedVal = stripQuotes(binMatch[3]);
    return {
      col: col,
      op: op,
      rawVal: parsedVal.value,
      quoted: parsedVal.quoted,
      regex:
        op === "LIKE" || op === "ILIKE"
          ? buildLikeRegex(parsedVal.value)
          : null,
    };
  }

  function evaluateClause(row, parsed) {
    const cell = resolveRowField(row, parsed.col);
    if (parsed.op === "IS NULL") return cell === null || cell === undefined;
    if (parsed.op === "IS NOT NULL") return cell !== null && cell !== undefined;

    if (parsed.op === "IN" || parsed.op === "NOT IN") {
      const cellStr = toComparableString(cell).toLowerCase();
      const matched = parsed.list.some((item) => {
        if (!item.quoted && isFiniteNumeric(item.value) && isFiniteNumeric(cell)) {
          return Number(cell) === Number(item.value);
        }
        return cellStr === item.value.toLowerCase();
      });
      return parsed.op === "IN" ? matched : !matched;
    }

    if (parsed.op === "LIKE" || parsed.op === "ILIKE") {
      return parsed.regex.test(toComparableString(cell));
    }

    const bothNum =
      !parsed.quoted && isFiniteNumeric(parsed.rawVal) && isFiniteNumeric(cell);
    const a = bothNum ? Number(cell) : toComparableString(cell).toLowerCase();
    const b = bothNum
      ? Number(parsed.rawVal)
      : String(parsed.rawVal).toLowerCase();

    switch (parsed.op) {
      case "=":
        return a === b;
      case "!=":
      case "<>":
        return a !== b;
      case ">":
        return a > b;
      case ">=":
        return a >= b;
      case "<":
        return a < b;
      case "<=":
        return a <= b;
      default:
        return false;
    }
  }

  function filterRows(rows, query) {
    if (!Array.isArray(rows)) return [];
    const q = query === null || query === undefined ? "" : String(query).trim();
    if (!q) return rows.slice();

    const whereMatch = q.match(/^where\s+(.+)$/i);
    if (whereMatch) {
      const clauses = splitSqlAnd(whereMatch[1]);
      if (!clauses.length) return [];
      const parsedClauses = [];
      for (let i = 0; i < clauses.length; i++) {
        const parsed = parseWhereClause(clauses[i]);
        if (!parsed) return [];
        parsedClauses.push(parsed);
      }
      return rows.filter((row) =>
        parsedClauses.every((c) => evaluateClause(row, c))
      );
    }

    const needle = q.toLowerCase();
    return rows.filter((row) => {
      if (!row || typeof row !== "object") return false;
      const values = Object.values(row);
      for (let i = 0; i < values.length; i++) {
        if (toComparableString(values[i]).toLowerCase().includes(needle)) {
          return true;
        }
      }
      return false;
    });
  }

  function formatSqlLiteral(val) {
    if (val === null || val === undefined) return "NULL";
    if (typeof val === "number") return String(val);
    if (typeof val === "boolean") return val ? "TRUE" : "FALSE";
    if (typeof val === "object") {
      return "'" + JSON.stringify(val).replace(/'/g, "''") + "'::jsonb";
    }
    return "'" + String(val).replace(/'/g, "''") + "'";
  }

  function createWorkbenchStore(initialData) {
    const seed = deepClone(initialData || DEFAULT_WORKBENCH_DATA);
    const tableNames = Object.keys(seed);
    const defaultTable = seed.orders ? "orders" : tableNames[0] || "orders";

    let tables = deepClone(seed);
    let activeTable = defaultTable;
    let history = [{ table: defaultTable, filterRowId: null }];
    let historyIndex = 0;
    const dirtyCells = new Map();

    function findRow(table, rowId) {
      const list = tables[table];
      if (!Array.isArray(list)) return null;
      const target = String(rowId);
      for (let i = 0; i < list.length; i++) {
        if (String(list[i].id) === target) return list[i];
      }
      return null;
    }

    function valuesEqual(a, b) {
      if (typeof a === "object" && a !== null && typeof b === "object" && b !== null) {
        return JSON.stringify(a) === JSON.stringify(b);
      }
      return a === b;
    }

    return {
      get tables() {
        return tables;
      },
      get activeTable() {
        return activeTable;
      },
      get history() {
        return history;
      },
      get historyIndex() {
        return historyIndex;
      },
      get currentEntry() {
        return history[historyIndex] || { table: activeTable, filterRowId: null };
      },
      get canBack() {
        return historyIndex > 0;
      },
      get canForward() {
        return historyIndex < history.length - 1;
      },
      get dirtyCells() {
        return dirtyCells;
      },
      jumpTo(table, filterRowId) {
        if (!tables[table]) return null;
        const normalizedId = filterRowId === undefined ? null : filterRowId;
        history = history.slice(0, historyIndex + 1);
        const entry = { table: table, filterRowId: normalizedId };
        history.push(entry);
        historyIndex = history.length - 1;
        activeTable = table;
        return entry;
      },
      back() {
        if (historyIndex <= 0) return null;
        historyIndex -= 1;
        activeTable = history[historyIndex].table;
        return history[historyIndex];
      },
      forward() {
        if (historyIndex >= history.length - 1) return null;
        historyIndex += 1;
        activeTable = history[historyIndex].table;
        return history[historyIndex];
      },
      stageEdit(table, rowId, col, value) {
        const row = findRow(table, rowId);
        if (!row || !Object.prototype.hasOwnProperty.call(row, col)) return false;

        const orig = row[col];
        let nextVal = value;
        if (typeof orig === "number" && typeof value === "string") {
          const trimmed = value.trim();
          if (trimmed !== "" && Number.isFinite(Number(trimmed))) {
            nextVal = Number(trimmed);
          }
        } else if (
          typeof orig === "object" &&
          orig !== null &&
          typeof value === "string"
        ) {
          try {
            nextVal = JSON.parse(value);
          } catch (_) {
            return false;
          }
        }

        const key = table + ":" + rowId + ":" + col;
        if (valuesEqual(orig, nextVal)) {
          dirtyCells.delete(key);
        } else {
          dirtyCells.set(
            key,
            typeof nextVal === "object" && nextVal !== null
              ? deepClone(nextVal)
              : nextVal
          );
        }
        return true;
      },
      getCellValue(table, rowId, col) {
        const key = table + ":" + rowId + ":" + col;
        if (dirtyCells.has(key)) return dirtyCells.get(key);
        const row = findRow(table, rowId);
        return row ? row[col] : undefined;
      },
      isDirty(table, rowId, col) {
        return dirtyCells.has(table + ":" + rowId + ":" + col);
      },
      dirtyCount() {
        return dirtyCells.size;
      },
      commit() {
        if (dirtyCells.size === 0) {
          return { committedCount: 0, sqlPreview: "" };
        }
        const grouped = new Map();
        const updates = [];

        dirtyCells.forEach((val, key) => {
          const first = key.indexOf(":");
          const second = key.indexOf(":", first + 1);
          const table = key.slice(0, first);
          const rowId = key.slice(first + 1, second);
          const col = key.slice(second + 1);
          const row = findRow(table, rowId);
          if (!row) return;
          updates.push({ row: row, col: col, val: val });
          const groupKey = table + ":" + rowId;
          if (!grouped.has(groupKey)) {
            grouped.set(groupKey, { table: table, rowId: rowId, sets: [] });
          }
          grouped.get(groupKey).sets.push(col + " = " + formatSqlLiteral(val));
        });

        for (let i = 0; i < updates.length; i++) {
          const u = updates[i];
          u.row[u.col] =
            typeof u.val === "object" && u.val !== null
              ? deepClone(u.val)
              : u.val;
        }

        const statements = ["BEGIN;"];
        grouped.forEach((g) => {
          const idLiteral = isFiniteNumeric(g.rowId)
            ? g.rowId
            : formatSqlLiteral(g.rowId);
          statements.push(
            "UPDATE " +
              g.table +
              " SET " +
              g.sets.join(", ") +
              " WHERE id = " +
              idLiteral +
              ";"
          );
        });
        statements.push("COMMIT;");

        const count = updates.length;
        dirtyCells.clear();
        return {
          committedCount: count,
          sqlPreview: statements.join("\n"),
        };
      },
      reset() {
        tables = deepClone(seed);
        activeTable = defaultTable;
        history = [{ table: defaultTable, filterRowId: null }];
        historyIndex = 0;
        dirtyCells.clear();
      },
    };
  }

  function stripSqlComments(sql) {
    return String(sql || "")
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/--[^\n\r]*/g, " ")
      .trim()
      .replace(/;+\s*$/, "")
      .trim();
  }

  function sortRowsBy(rows, orderCol, direction) {
    const dir = direction === "DESC" ? -1 : 1;
    return rows.slice().sort((a, b) => {
      const av = resolveRowField(a, orderCol);
      const bv = resolveRowField(b, orderCol);
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (isFiniteNumeric(av) && isFiniteNumeric(bv)) {
        return (Number(av) - Number(bv)) * dir;
      }
      return toComparableString(av).localeCompare(toComparableString(bv)) * dir;
    });
  }

  function splitSelectList(selectStr) {
    const items = [];
    let cur = "";
    let depth = 0;
    let quote = null;
    for (let i = 0; i < selectStr.length; i++) {
      const ch = selectStr[i];
      if (quote) {
        cur += ch;
        if (ch === quote) quote = null;
      } else if (ch === "'" || ch === '"') {
        quote = ch;
        cur += ch;
      } else if (ch === "(") {
        depth++;
        cur += ch;
      } else if (ch === ")") {
        depth = Math.max(0, depth - 1);
        cur += ch;
      } else if (ch === "," && depth === 0) {
        items.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) items.push(cur.trim());
    return items;
  }

  function nowMs() {
    if (
      typeof performance !== "undefined" &&
      typeof performance.now === "function"
    ) {
      return performance.now();
    }
    return Date.now();
  }

  function runMockSql(sql, tables) {
    const t0 = nowMs();
    const elapsed = () => Math.max(0.3, Number((nowMs() - t0).toFixed(2)));
    const cleaned = stripSqlComments(sql);

    if (!cleaned) {
      return {
        columns: [],
        rows: [],
        elapsedMs: elapsed(),
        error: "Empty SQL query.",
      };
    }

    if (!/^SELECT\s+/i.test(cleaned)) {
      return {
        columns: [],
        rows: [],
        elapsedMs: elapsed(),
        error:
          "Only read-only SELECT queries are supported in the browser sandbox.",
      };
    }

    const db = tables || DEFAULT_WORKBENCH_DATA;
    const isJoinGroup =
      /\bJOIN\b/i.test(cleaned) && /\bGROUP\s+BY\b/i.test(cleaned);

    if (isJoinGroup) {
      const customers = Array.isArray(db.customers) ? db.customers : [];
      const orders = Array.isArray(db.orders) ? db.orders : [];

      const selectPartMatch = cleaned.match(/^SELECT\s+([\s\S]+?)\s+FROM\s+/i);
      const whereMatch = cleaned.match(
        /\bWHERE\s+([\s\S]+?)(?=\s+GROUP\s+BY\b|\s+ORDER\s+BY\b|\s+LIMIT\b|$)/i
      );
      const orderMatch = cleaned.match(
        /\bORDER\s+BY\s+([a-zA-Z_][a-zA-Z0-9_.]*)(?:\s+(ASC|DESC))?/i
      );
      const limitMatch = cleaned.match(/\bLIMIT\s+(\d+)/i);

      let joinedPairs = [];
      for (let i = 0; i < orders.length; i++) {
        const order = orders[i];
        const cust = customers.find((c) => Number(c.id) === Number(order.customer_id));
        if (!cust) continue;
        joinedPairs.push({
          customer: cust,
          order: order,
          flat: Object.assign({}, cust, order, {
            "c.id": cust.id,
            "c.full_name": cust.full_name,
            "c.email": cust.email,
            "c.country_code": cust.country_code,
            "c.tier": cust.tier,
            "o.id": order.id,
            "o.order_number": order.order_number,
            "o.customer_id": order.customer_id,
            "o.status": order.status,
            "o.total_amount": order.total_amount,
            "o.currency": order.currency,
          }),
        });
      }

      if (whereMatch) {
        const clauses = splitSqlAnd(whereMatch[1]);
        const parsed = clauses.map(parseWhereClause);
        if (parsed.some((p) => !p)) {
          return {
            columns: [],
            rows: [],
            elapsedMs: elapsed(),
            error: "Unsupported WHERE clause syntax in JOIN query.",
          };
        }
        joinedPairs = joinedPairs.filter((pair) =>
          parsed.every((p) => evaluateClause(pair.flat, p))
        );
      }

      const aggMap = new Map();
      for (let i = 0; i < joinedPairs.length; i++) {
        const pair = joinedPairs[i];
        const cid = pair.customer.id;
        if (!aggMap.has(cid)) {
          aggMap.set(cid, {
            id: pair.customer.id,
            full_name: pair.customer.full_name,
            email: pair.customer.email,
            country_code: pair.customer.country_code,
            tier: pair.customer.tier,
            orders_count: 0,
            lifetime_value_eur: 0,
          });
        }
        const entry = aggMap.get(cid);
        entry.orders_count += 1;
        entry.lifetime_value_eur =
          Math.round(
            (entry.lifetime_value_eur + Number(pair.order.total_amount || 0)) *
              100
          ) / 100;
      }

      let rawAggRows = Array.from(aggMap.values());
      const selectItems = selectPartMatch
        ? splitSelectList(selectPartMatch[1])
        : [];

      let columns = [
        "full_name",
        "email",
        "orders_count",
        "lifetime_value_eur",
      ];
      let projectedRows = rawAggRows;

      if (selectItems.length && selectItems[0] !== "*") {
        const spec = selectItems.map((item) => {
          const asMatch = item.match(/^([\s\S]+?)\s+AS\s+([a-zA-Z_][a-zA-Z0-9_]*)$/i);
          const expr = (asMatch ? asMatch[1] : item).trim();
          const alias = asMatch
            ? asMatch[2]
            : expr.includes(".")
              ? expr.split(".").pop()
              : expr;
          return { expr: expr, alias: alias };
        });

        columns = spec.map((s) => s.alias);
        projectedRows = rawAggRows.map((r) => {
          const out = {};
          for (let i = 0; i < spec.length; i++) {
            const s = spec[i];
            if (/^COUNT\s*\(/i.test(s.expr)) {
              out[s.alias] = r.orders_count;
            } else if (/^SUM\s*\(/i.test(s.expr)) {
              out[s.alias] = r.lifetime_value_eur;
            } else {
              out[s.alias] = resolveRowField(r, s.expr);
            }
          }
          return out;
        });
      }

      if (orderMatch) {
        const orderCol = orderMatch[1].includes(".")
          ? orderMatch[1].split(".").pop()
          : orderMatch[1];
        const dir = (orderMatch[2] || "ASC").toUpperCase();
        projectedRows = sortRowsBy(projectedRows, orderCol, dir);
      }

      if (limitMatch) {
        projectedRows = projectedRows.slice(0, parseInt(limitMatch[1], 10));
      }

      return {
        columns: columns,
        rows: projectedRows,
        elapsedMs: elapsed(),
        error: null,
      };
    }

    const selectMatch = cleaned.match(
      /^SELECT\s+([\s\S]+?)\s+FROM\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+(?:AS\s+)?(?!WHERE\b|ORDER\b|LIMIT\b|GROUP\b)[a-zA-Z_][a-zA-Z0-9_]*)?([\s\S]*)$/i
    );
    if (!selectMatch) {
      return {
        columns: [],
        rows: [],
        elapsedMs: elapsed(),
        error:
          "Syntax error. Expected: SELECT <cols> FROM <table> [WHERE ...] [ORDER BY ...] [LIMIT n].",
      };
    }

    const selectClause = selectMatch[1].trim();
    const tableName = selectMatch[2].toLowerCase();
    const remainder = selectMatch[3].trim();

    if (!Array.isArray(db[tableName])) {
      return {
        columns: [],
        rows: [],
        elapsedMs: elapsed(),
        error:
          'Table "' +
          tableName +
          '" not found. Available tables: ' +
          Object.keys(db).join(", ") +
          ".",
      };
    }

    const whereMatch = remainder.match(
      /^WHERE\s+([\s\S]+?)(?=\s+ORDER\s+BY\b|\s+LIMIT\b|$)/i
    );
    const orderMatch = remainder.match(
      /\bORDER\s+BY\s+([a-zA-Z_][a-zA-Z0-9_.]*)(?:\s+(ASC|DESC))?/i
    );
    const limitMatch = remainder.match(/\bLIMIT\s+(\d+)/i);

    let working = db[tableName].slice();
    if (whereMatch) {
      const clauses = splitSqlAnd(whereMatch[1]);
      if (!clauses.length || clauses.some((c) => !parseWhereClause(c))) {
        return {
          columns: [],
          rows: [],
          elapsedMs: elapsed(),
          error: "Invalid WHERE predicate: " + whereMatch[1].trim(),
        };
      }
      working = filterRows(working, "WHERE " + whereMatch[1].trim());
    }

    if (orderMatch) {
      working = sortRowsBy(
        working,
        orderMatch[1],
        (orderMatch[2] || "ASC").toUpperCase()
      );
    }

    if (limitMatch) {
      working = working.slice(0, parseInt(limitMatch[1], 10));
    }

    if (selectClause === "*") {
      const sample = working[0] || db[tableName][0] || {};
      const cols = Object.keys(sample);
      return {
        columns: cols,
        rows: working.map((r) => deepClone(r)),
        elapsedMs: elapsed(),
        error: null,
      };
    }

    const items = splitSelectList(selectClause);
    const isAggregateOnly = items.every((item) =>
      /^(COUNT|SUM|AVG|MIN|MAX)\s*\(/i.test(item)
    );
    if (isAggregateOnly) {
      const outRow = {};
      const cols = [];
      for (let i = 0; i < items.length; i++) {
        const asMatch = items[i].match(
          /^([A-Z]+)\s*\(([^)]+)\)(?:\s+AS\s+([a-zA-Z_][a-zA-Z0-9_]*))?$/i
        );
        if (!asMatch) {
          return {
            columns: [],
            rows: [],
            elapsedMs: elapsed(),
            error: "Unsupported aggregate expression: " + items[i],
          };
        }
        const fn = asMatch[1].toUpperCase();
        const arg = asMatch[2].trim();
        const alias = asMatch[3] || fn.toLowerCase();
        cols.push(alias);
        if (fn === "COUNT") {
          outRow[alias] = working.length;
        } else {
          const nums = working
            .map((r) => Number(resolveRowField(r, arg)))
            .filter(Number.isFinite);
          if (fn === "SUM") {
            outRow[alias] =
              Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100;
          } else if (fn === "AVG") {
            outRow[alias] = nums.length
              ? Math.round(
                  (nums.reduce((a, b) => a + b, 0) / nums.length) * 100
                ) / 100
              : 0;
          } else if (fn === "MIN") {
            outRow[alias] = nums.length ? Math.min.apply(null, nums) : null;
          } else if (fn === "MAX") {
            outRow[alias] = nums.length ? Math.max.apply(null, nums) : null;
          }
        }
      }
      return {
        columns: cols,
        rows: [outRow],
        elapsedMs: elapsed(),
        error: null,
      };
    }

    const specs = items.map((item) => {
      const asMatch = item.match(/^([\s\S]+?)\s+AS\s+([a-zA-Z_][a-zA-Z0-9_]*)$/i);
      const expr = (asMatch ? asMatch[1] : item).trim();
      const colName = expr.includes(".") ? expr.split(".").pop() : expr;
      const alias = asMatch ? asMatch[2] : colName;
      return { colName: colName, alias: alias };
    });

    const columns = specs.map((s) => s.alias);
    const projected = working.map((row) => {
      const out = {};
      for (let i = 0; i < specs.length; i++) {
        out[specs[i].alias] = resolveRowField(row, specs[i].colName);
      }
      return out;
    });

    return {
      columns: columns,
      rows: projected,
      elapsedMs: elapsed(),
      error: null,
    };
  }

  const REORDER_COLUMN_DDL = {
    order_number: {
      pg: "VARCHAR(32) NOT NULL UNIQUE",
      mysql: "VARCHAR(32) NOT NULL",
    },
    status: {
      pg: "order_status NOT NULL DEFAULT 'pending'",
      mysql:
        "ENUM('delivered','shipped','pending','processing','refunded') NOT NULL",
    },
    total_amount: {
      pg: "NUMERIC(10, 2) NOT NULL",
      mysql: "DECIMAL(10, 2) NOT NULL",
    },
  };

  function generateReorderSql(dialect, columns) {
    const cols =
      Array.isArray(columns) && columns.length
        ? columns.map((c) => String(c).trim()).filter(Boolean)
        : ["order_number", "status", "total_amount"];

    if (String(dialect).toLowerCase() === "mysql") {
      return cols
        .map((col, idx) => {
          const def =
            (REORDER_COLUMN_DDL[col] && REORDER_COLUMN_DDL[col].mysql) ||
            "VARCHAR(255)";
          const afterCol = idx === 0 ? "id" : cols[idx - 1];
          return (
            "ALTER TABLE orders MODIFY COLUMN " +
            col +
            " " +
            def +
            " AFTER " +
            afterCol +
            ";"
          );
        })
        .join("\n");
    }

    const colDefs = ["  id BIGSERIAL PRIMARY KEY"].concat(
      cols.map((col) => {
        const def =
          (REORDER_COLUMN_DDL[col] && REORDER_COLUMN_DDL[col].pg) || "TEXT";
        return "  " + col + " " + def;
      }),
      [
        "  customer_id BIGINT NOT NULL REFERENCES customers(id)",
        "  currency CHAR(3) NOT NULL DEFAULT 'EUR'",
        "  metadata JSONB NOT NULL DEFAULT '{}'::jsonb",
      ]
    );

    const allCols = ["id"].concat(cols, [
      "customer_id",
      "currency",
      "metadata",
    ]);
    const colList = allCols.join(", ");

    return [
      "BEGIN;",
      "CREATE TABLE orders__new (",
      colDefs.join(",\n"),
      ");",
      "INSERT INTO orders__new (" + colList + ")",
      "SELECT " + colList + " FROM orders;",
      "DROP TABLE orders;",
      "ALTER TABLE orders__new RENAME TO orders;",
      "CREATE INDEX idx_orders_customer_id ON orders (customer_id);",
      "COMMIT;",
    ].join("\n");
  }

  function isSubsequence(needle, haystack) {
    let ni = 0;
    for (let hi = 0; hi < haystack.length && ni < needle.length; hi++) {
      if (haystack[hi] === needle[ni]) ni++;
    }
    return ni === needle.length;
  }

  function filterCommands(commands, rawInput) {
    if (!Array.isArray(commands)) return [];
    const q = String(rawInput || "")
      .trim()
      .replace(/^:+/, "")
      .trim()
      .toLowerCase();
    if (!q) return commands.slice();

    const scored = [];
    for (let i = 0; i < commands.length; i++) {
      const item = commands[i];
      const name = String(item.cmd || "").replace(/^:+/, "").toLowerCase();
      const aliases = Array.isArray(item.aliases)
        ? item.aliases.map((a) => String(a).replace(/^:+/, "").toLowerCase())
        : [];
      const desc = String(item.desc || "").toLowerCase();

      let score = Infinity;
      if (name === q) {
        score = 0;
      } else if (aliases.includes(q)) {
        score = 1;
      } else if (name.startsWith(q)) {
        score = 2;
      } else if (aliases.some((a) => a.startsWith(q))) {
        score = 3;
      } else if (name.includes(q) || aliases.some((a) => a.includes(q))) {
        score = 4;
      } else if (desc.includes(q)) {
        score = 5;
      } else if (
        isSubsequence(q, name) ||
        aliases.some((a) => isSubsequence(q, a))
      ) {
        score = 6;
      }

      if (score < Infinity) {
        scored.push({ item: item, score: score, index: i });
      }
    }

    scored.sort((a, b) => a.score - b.score || a.index - b.index);
    return scored.map((s) => s.item);
  }

  const api = {
    escapeHtml: escapeHtml,
    filterRows: filterRows,
    createWorkbenchStore: createWorkbenchStore,
    runMockSql: runMockSql,
    generateReorderSql: generateReorderSql,
    filterCommands: filterCommands,
    DEFAULT_WORKBENCH_DATA: DEFAULT_WORKBENCH_DATA,
    VIEWS: VIEWS,
    VIEW_ORDER: VIEW_ORDER,
    PALETTE_COMMANDS: PALETTE_COMMANDS,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  globalScope.DBasedLogic = api;

  /* ============================================================
     BROWSER DOM WIRING
     ============================================================ */

  if (typeof document === "undefined" || typeof window === "undefined") {
    return;
  }

  function isReducedMotion() {
    return Boolean(
      window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function isEditableTarget(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toUpperCase();
    return (
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      Boolean(el.isContentEditable)
    );
  }

  function isElementVisible(el) {
    if (!el) return false;
    return !el.hidden && (el.classList.contains("open") || el.classList.contains("is-open") || el.getAttribute("aria-hidden") === "false");
  }

  function getFocusableElements(container) {
    if (!container) return [];
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => !el.hidden && el.offsetParent !== null);
  }

  function trapFocus(container, event) {
    if (event.key !== "Tab") return;
    const focusables = getFocusableElements(container);
    if (!focusables.length) {
      event.preventDefault();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function wireTablistArrows(tabs, onSelect) {
    tabs.forEach((tab, idx) => {
      tab.addEventListener("keydown", (e) => {
        let nextIdx = -1;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
        else if (e.key === "ArrowLeft")
          nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = tabs.length - 1;
        if (nextIdx !== -1) {
          e.preventDefault();
          tabs[nextIdx].focus();
          onSelect(tabs[nextIdx], nextIdx);
        }
      });
    });
  }

  function setImgWithFallback(imgEl, relativePath) {
    if (!imgEl || !relativePath) return;
    delete imgEl.dataset.triedParent;
    delete imgEl.dataset.triedRaw;
    imgEl.onerror = function () {
      if (!imgEl.dataset.triedParent) {
        imgEl.dataset.triedParent = "1";
        imgEl.src = "../" + relativePath;
      } else if (!imgEl.dataset.triedRaw) {
        imgEl.dataset.triedRaw = "1";
        imgEl.src =
          "https://raw.githubusercontent.com/tsndr/dbased/main/" + relativePath;
      }
    };
    imgEl.src = relativePath;
  }

  function isNearViewport(el, margin) {
    if (!el) return false;
    const pad = typeof margin === "number" ? margin : 220;
    const rect = el.getBoundingClientRect();
    return rect.bottom > -pad && rect.top < window.innerHeight + pad;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const modalCallbacks = {
      isAnyOpen: () => false,
    };

    /* 1. Theme Toggle */
    const themeToggle = document.getElementById("theme-toggle");
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    let canvasRedraw = null;

    function getSavedTheme() {
      try {
        const stored = window.localStorage.getItem("dbased-theme");
        if (stored === "light" || stored === "dark") return stored;
      } catch (_) {
        // Ignore storage errors
      }
      return "dark";
    }

    function applyTheme(theme) {
      const next = theme === "light" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      if (themeToggle) {
        themeToggle.setAttribute("aria-pressed", next === "light" ? "true" : "false");
      }
      if (themeColorMeta) {
        themeColorMeta.setAttribute("content", next === "light" ? "#f4f5f8" : "#12141a");
      }
      try {
        window.localStorage.setItem("dbased-theme", next);
      } catch (_) {
        // Ignore storage errors
      }
      if (typeof canvasRedraw === "function") canvasRedraw();
    }

    applyTheme(getSavedTheme());
    if (themeToggle) {
      themeToggle.addEventListener("click", () => {
        const cur = document.documentElement.dataset.theme;
        applyTheme(cur === "light" ? "dark" : "light");
      });
    }

    /* 2. Header Scroll State & Mobile Drawer */
    const siteHeader = document.getElementById("site-header");
    const mobileMenuBtn = document.getElementById("mobile-menu-btn");
    const mobileDrawer = document.getElementById("mobile-drawer");

    if (siteHeader) {
      const updateHeaderScrolled = () => {
        siteHeader.classList.toggle("is-scrolled", window.scrollY > 18);
      };
      updateHeaderScrolled();
      window.addEventListener("scroll", updateHeaderScrolled, { passive: true });
    }

    function setMobileDrawer(open) {
      if (!mobileDrawer) return;
      mobileDrawer.hidden = !open;
      mobileDrawer.classList.toggle("is-open", open);
      if (mobileMenuBtn) {
        mobileMenuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      }
    }

    if (mobileMenuBtn && mobileDrawer) {
      mobileMenuBtn.addEventListener("click", () => {
        setMobileDrawer(Boolean(mobileDrawer.hidden));
      });
      mobileDrawer.addEventListener("click", (e) => {
        if (e.target.closest("a, button")) {
          setMobileDrawer(false);
        }
      });
      document.addEventListener("click", (e) => {
        if (mobileDrawer.hidden) return;
        const container = siteHeader || mobileDrawer;
        if (!container.contains(e.target)) {
          setMobileDrawer(false);
        }
      });
    }

    /* 3. Scrollspy */
    const navLinks = Array.from(
      document.querySelectorAll(".nav-link, .mobile-nav-link")
    );
    const spyIds = ["playground", "workspace", "architecture", "installation", "shortcuts"];
    const spySections = spyIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (navLinks.length && spySections.length && "IntersectionObserver" in window) {
      const setActiveNav = (id) => {
        navLinks.forEach((link) => {
          const active = link.getAttribute("href") === "#" + id;
          link.classList.toggle("active", active);
          if (active) link.setAttribute("aria-current", "page");
          else link.removeAttribute("aria-current");
        });
      };

      const spyObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
          if (visible.length) {
            setActiveNav(visible[0].target.id);
          }
        },
        { rootMargin: "-20% 0px -60% 0px", threshold: [0.05, 0.25, 0.5] }
      );
      spySections.forEach((sec) => spyObserver.observe(sec));
    }

    /* 4. Hero Relational Constellation Canvas & 3D Tilt */
    const canvas = document.getElementById("schema-constellation");
    if (canvas && canvas.getContext) {
      const ctx = canvas.getContext("2d");
      const nodes = [
        { id: "customers", x: 0.14, y: 0.24 },
        { id: "orders", x: 0.36, y: 0.18 },
        { id: "order_items", x: 0.66, y: 0.22 },
        { id: "products", x: 0.87, y: 0.34 },
        { id: "invoices", x: 0.2, y: 0.78 },
        { id: "shipments", x: 0.82, y: 0.76 },
      ];
      const edges = [
        [0, 1, 0.12],
        [1, 2, 0.45],
        [3, 2, 0.72],
        [1, 4, 0.28],
        [1, 5, 0.61],
        [0, 4, 0.86],
      ];

      let width = 0;
      let height = 0;
      let rafId = null;
      let inViewport = true;
      let lastTime = 0;
      let progress = 0;

      function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawFrame(progress);
      }

      function drawFrame(t) {
        if (!width || !height) return;
        const light = document.documentElement.dataset.theme === "light";
        ctx.clearRect(0, 0, width, height);

        const edgeColor = light
          ? "rgba(28, 113, 216, 0.16)"
          : "rgba(98, 160, 234, 0.18)";
        const packetColor = light
          ? "rgba(28, 113, 216, 0.75)"
          : "rgba(138, 192, 248, 0.9)";
        const nodeBg = light
          ? "rgba(255, 255, 255, 0.78)"
          : "rgba(26, 30, 38, 0.78)";
        const nodeBorder = light
          ? "rgba(28, 113, 216, 0.26)"
          : "rgba(98, 160, 234, 0.28)";
        const textColor = light
          ? "rgba(28, 36, 48, 0.78)"
          : "rgba(218, 228, 244, 0.78)";

        ctx.lineWidth = 1.25;
        edges.forEach((edge) => {
          const a = nodes[edge[0]];
          const b = nodes[edge[1]];
          const ax = a.x * width;
          const ay = a.y * height;
          const bx = b.x * width;
          const by = b.y * height;

          ctx.beginPath();
          ctx.strokeStyle = edgeColor;
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();

          const p = (t * 0.14 + edge[2]) % 1;
          const px = ax + (bx - ax) * p;
          const py = ay + (by - ay) * p;
          ctx.beginPath();
          ctx.fillStyle = packetColor;
          ctx.arc(px, py, 2.6, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        nodes.forEach((node) => {
          const nx = node.x * width;
          const ny = node.y * height;
          const labelW = ctx.measureText(node.id).width + 18;
          const labelH = 24;
          const rx = nx - labelW / 2;
          const ry = ny - labelH / 2;

          ctx.beginPath();
          ctx.fillStyle = nodeBg;
          ctx.strokeStyle = nodeBorder;
          if (typeof ctx.roundRect === "function") {
            ctx.roundRect(rx, ry, labelW, labelH, 6);
          } else {
            ctx.rect(rx, ry, labelW, labelH);
          }
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = textColor;
          ctx.fillText(node.id, nx, ny + 0.5);
        });
      }

      function stopLoop() {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      }

      function step(ts) {
        if (!inViewport || document.hidden || isReducedMotion()) {
          stopLoop();
          return;
        }
        if (lastTime) {
          progress += Math.min((ts - lastTime) / 1000, 0.1);
        }
        lastTime = ts;
        drawFrame(progress);
        rafId = requestAnimationFrame(step);
      }

      function syncLoop() {
        if (inViewport && !document.hidden && !isReducedMotion()) {
          if (rafId === null) {
            lastTime = 0;
            rafId = requestAnimationFrame(step);
          }
        } else {
          stopLoop();
          drawFrame(progress);
        }
      }

      canvasRedraw = () => drawFrame(progress);
      resizeCanvas();

      window.addEventListener("resize", resizeCanvas);
      document.addEventListener("visibilitychange", syncLoop);

      if ("IntersectionObserver" in window) {
        const heroObserver = new IntersectionObserver(
          (entries) => {
            inViewport = entries[0] ? entries[0].isIntersecting : false;
            syncLoop();
          },
          { threshold: 0.01 }
        );
        heroObserver.observe(canvas);
      }
      syncLoop();
    }

    const heroImg = document.getElementById("hero-img");
    if (heroImg) {
      const heroPath = heroImg.getAttribute("src") || "assets/content.png";
      heroImg.addEventListener("error", () => {
        if (!heroImg.dataset.triedParent) {
          heroImg.dataset.triedParent = "1";
          heroImg.src = "../" + heroPath;
        } else if (!heroImg.dataset.triedRaw) {
          heroImg.dataset.triedRaw = "1";
          heroImg.src =
            "https://raw.githubusercontent.com/tsndr/dbased/main/" + heroPath;
        }
      });
      if (heroImg.complete && heroImg.naturalWidth === 0) {
        setImgWithFallback(heroImg, heroPath);
      }
    }

    const heroTilt = document.getElementById("hero-tilt");
    if (
      heroTilt &&
      !isReducedMotion() &&
      window.matchMedia &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      heroTilt.addEventListener("pointermove", (e) => {
        if (isReducedMotion()) return;
        const rect = heroTilt.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        heroTilt.style.setProperty("--rx", (-ny * 4).toFixed(2) + "deg");
        heroTilt.style.setProperty("--ry", (nx * 4).toFixed(2) + "deg");
      });
      heroTilt.addEventListener("pointerleave", () => {
        heroTilt.style.setProperty("--rx", "0deg");
        heroTilt.style.setProperty("--ry", "0deg");
      });
    }

    /* 5. Interactive Mini-Workbench (#playground) */
    const playground = document.getElementById("playground");
    const store = createWorkbenchStore(DEFAULT_WORKBENCH_DATA);
    let selectedJsonRowId = 10482;
    let highlightRowId = null;
    let activeWbTab = "grid";
    let toastTimer = null;

    if (playground) {
      const wbTabs = Array.from(playground.querySelectorAll("[data-wb-tab]"));
      const wbPanels = Array.from(
        playground.querySelectorAll("[data-wb-panel], #wb-panel-grid, #wb-panel-sql")
      );
      const wbTableBtns = Array.from(
        playground.querySelectorAll("[data-wb-table]")
      );
      const wbBack = document.getElementById("wb-back");
      const wbFwd = document.getElementById("wb-fwd");
      const wbFilter = document.getElementById("wb-filter");
      const wbFilterBtns = Array.from(
        playground.querySelectorAll("[data-wb-filter]")
      );
      const wbCommit = document.getElementById("wb-commit");
      const wbReset = document.getElementById("wb-reset");
      const wbToast = document.getElementById("wb-toast");
      const wbGridHead =
        document.getElementById("wb-grid-head") ||
        playground.querySelector("#wb-grid thead, #wb-table thead, table.wb-table thead");
      const wbGridBody =
        document.getElementById("wb-grid-body") ||
        playground.querySelector("#wb-grid tbody, #wb-table tbody, table.wb-table tbody");
      const wbActiveTableEl =
        document.getElementById("wb-table-badge") ||
        document.getElementById("wb-active-table") ||
        document.getElementById("wb-table-name");
      const wbRowCountEl =
        document.getElementById("wb-grid-footer") ||
        document.getElementById("wb-row-count") ||
        document.getElementById("wb-status-meta");
      const wbJsonInput = document.getElementById("wb-json-input");
      const wbJsonApply = document.getElementById("wb-json-apply");
      const wbJsonMeta =
        document.getElementById("wb-inspector-title") ||
        document.getElementById("wb-json-meta") ||
        document.getElementById("wb-json-title");
      const wbVimMode = document.getElementById("wb-vim-mode");
      const wbVimPos = document.getElementById("wb-vim-pos");
      const wbSqlEditor = document.getElementById("wb-sql-editor");
      const wbSqlRun = document.getElementById("wb-sql-run");
      const wbSqlCmd = document.getElementById("wb-sql-cmd");
      const wbSqlMode = document.getElementById("wb-sql-mode");
      const wbSqlResults = document.getElementById("wb-sql-results");
      const wbSqlMeta = document.getElementById("wb-sql-meta");
      const wbSqlPresets = Array.from(
        playground.querySelectorAll("[data-sql-preset]")
      );

      function showToast(msg, isError) {
        if (!wbToast) return;
        wbToast.textContent = msg;
        wbToast.hidden = false;
        wbToast.classList.add("is-visible");
        wbToast.classList.toggle("is-error", Boolean(isError));
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          wbToast.classList.remove("is-visible");
          wbToast.hidden = true;
        }, 3600);
      }

      function switchWbTab(tabName) {
        activeWbTab = tabName;
        wbTabs.forEach((btn) => {
          const active = btn.dataset.wbTab === tabName;
          btn.classList.toggle("active", active);
          btn.setAttribute("aria-selected", active ? "true" : "false");
        });
        wbPanels.forEach((panel) => {
          const panelKey =
            panel.dataset.wbPanel ||
            (panel.id === "wb-panel-sql" ? "sql" : "grid");
          const active = panelKey === tabName;
          panel.classList.toggle("active", active);
          panel.hidden = !active;
        });
        if (tabName === "sql") {
          executeWorkbenchSql();
        }
      }

      wbTabs.forEach((btn) => {
        btn.addEventListener("click", () => switchWbTab(btn.dataset.wbTab));
      });
      wireTablistArrows(wbTabs, (tab) => switchWbTab(tab.dataset.wbTab));

      function updateCommitAndNav() {
        const count = store.dirtyCount();
        if (wbCommit) {
          wbCommit.textContent = "";
          wbCommit.appendChild(
            document.createTextNode(
              "Commit " + count + " Change" + (count === 1 ? "" : "(s)") + " "
            )
          );
          const kbd = document.createElement("kbd");
          kbd.textContent = "Ctrl+S";
          wbCommit.appendChild(kbd);
          wbCommit.classList.toggle("is-dirty", count > 0);
          wbCommit.disabled = count === 0;
        }
        if (wbBack) wbBack.disabled = !store.canBack;
        if (wbFwd) wbFwd.disabled = !store.canForward;
        if (wbActiveTableEl) wbActiveTableEl.textContent = store.activeTable;
        wbTableBtns.forEach((btn) => {
          const active = btn.dataset.wbTable === store.activeTable;
          btn.classList.toggle("active", active);
          btn.setAttribute("aria-current", active ? "true" : "false");
        });
      }

      function loadJsonInspector(rowId) {
        if (!wbJsonInput) return;
        const val = store.getCellValue("orders", rowId, "metadata");
        if (val === undefined) return;
        selectedJsonRowId = rowId;
        wbJsonInput.value = JSON.stringify(val, null, 2);
        if (wbJsonMeta) {
          wbJsonMeta.textContent = "orders#" + rowId + " · metadata (jsonb)";
        }
      }

      function beginInlineEdit(td, table, rowId, col, isNumeric) {
        if (td.querySelector("input")) return;
        const currentVal = store.getCellValue(table, rowId, col);
        const input = document.createElement("input");
        input.type = isNumeric ? "number" : "text";
        if (isNumeric) input.step = "0.01";
        input.className = "wb-inline-input";
        input.value = currentVal === null || currentVal === undefined ? "" : String(currentVal);
        input.setAttribute("aria-label", "Edit " + col + " for row " + rowId);

        let finished = false;
        const finish = (save) => {
          if (finished) return;
          finished = true;
          if (save) {
            store.stageEdit(table, rowId, col, input.value);
          }
          renderWorkbenchGrid();
        };

        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            finish(true);
          } else if (e.key === "Escape") {
            e.preventDefault();
            finish(false);
          }
        });
        input.addEventListener("blur", () => finish(true));

        td.textContent = "";
        td.appendChild(input);
        input.focus();
        input.select();
      }

      function renderWorkbenchGrid() {
        updateCommitAndNav();
        if (!wbGridHead || !wbGridBody) return;

        const table = store.activeTable;
        const rawRows = store.tables[table] || [];
        const effectiveRows = rawRows.map((row) => {
          const copy = Object.assign({}, row);
          Object.keys(copy).forEach((col) => {
            if (store.isDirty(table, row.id, col)) {
              copy[col] = store.getCellValue(table, row.id, col);
            }
          });
          return copy;
        });

        const query = wbFilter ? wbFilter.value : "";
        const rows = filterRows(effectiveRows, query);
        const columns = rawRows.length ? Object.keys(rawRows[0]) : [];
        const meta = TABLE_COLUMN_META[table] || {};

        wbGridHead.textContent = "";
        const headTr = document.createElement("tr");
        columns.forEach((col) => {
          const th = document.createElement("th");
          th.scope = "col";
          const nameSpan = document.createElement("span");
          nameSpan.textContent = col;
          th.appendChild(nameSpan);
          if (meta[col] && meta[col].badge) {
            const badge = document.createElement("span");
            badge.className = "wb-col-badge";
            badge.textContent = meta[col].badge;
            th.appendChild(badge);
          }
          headTr.appendChild(th);
        });
        wbGridHead.appendChild(headTr);

        wbGridBody.textContent = "";
        if (!rows.length) {
          const emptyTr = document.createElement("tr");
          const emptyTd = document.createElement("td");
          emptyTd.colSpan = Math.max(columns.length, 1);
          emptyTd.className = "wb-empty-row";
          emptyTd.textContent = "No rows match current filter.";
          emptyTr.appendChild(emptyTd);
          wbGridBody.appendChild(emptyTr);
        } else {
          rows.forEach((row) => {
            const tr = document.createElement("tr");
            tr.dataset.rowId = String(row.id);
            if (highlightRowId !== null && String(row.id) === String(highlightRowId)) {
              tr.classList.add("row-highlight");
            }

            columns.forEach((col) => {
              const td = document.createElement("td");
              const dirty = store.isDirty(table, row.id, col);
              if (dirty) td.classList.add("cell-dirty");

              if (table === "orders" && col === "status") {
                const select = document.createElement("select");
                select.className = "wb-select";
                select.setAttribute(
                  "aria-label",
                  "Status for order " + row.id
                );
                ORDER_STATUSES.forEach((st) => {
                  const opt = document.createElement("option");
                  opt.value = st;
                  opt.textContent = st;
                  if (st === row[col]) opt.selected = true;
                  select.appendChild(opt);
                });
                select.addEventListener("change", () => {
                  store.stageEdit(table, row.id, col, select.value);
                  renderWorkbenchGrid();
                });
                td.appendChild(select);
              } else if (table === "orders" && col === "customer_id") {
                const wrap = document.createElement("span");
                wrap.className = "fk-cell";
                const valSpan = document.createElement("span");
                valSpan.textContent = String(row[col]);
                const fkBtn = document.createElement("button");
                fkBtn.type = "button";
                fkBtn.className = "fk-btn";
                fkBtn.textContent = ">";
                fkBtn.title = "Jump to customers.id = " + row[col];
                fkBtn.setAttribute(
                  "aria-label",
                  "Jump to customers.id = " + row[col]
                );
                fkBtn.addEventListener("click", () => {
                  if (wbFilter) wbFilter.value = "";
                  store.jumpTo("customers", row[col]);
                  highlightRowId = row[col];
                  renderWorkbenchGrid();
                  const targetTr = wbGridBody.querySelector(
                    'tr[data-row-id="' + row[col] + '"]'
                  );
                  if (targetTr) {
                    targetTr.scrollIntoView({
                      block: "nearest",
                      behavior: isReducedMotion() ? "auto" : "smooth",
                    });
                  }
                  showToast("FK Jump → customers.id = " + row[col] + " (Alt+← to return)");
                });
                wrap.appendChild(valSpan);
                wrap.appendChild(fkBtn);
                td.appendChild(wrap);
              } else if (table === "orders" && col === "metadata") {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "wb-json-pill";
                if (String(selectedJsonRowId) === String(row.id)) {
                  btn.classList.add("is-selected");
                }
                const compact = JSON.stringify(row[col]);
                btn.textContent =
                  compact.length > 34 ? compact.slice(0, 33) + "…}" : compact;
                btn.title = "Inspect JSONB in Vim side panel";
                btn.addEventListener("click", () => {
                  loadJsonInspector(row.id);
                  renderWorkbenchGrid();
                  if (wbJsonInput) wbJsonInput.focus();
                });
                td.appendChild(btn);
              } else if (meta[col] && meta[col].editable) {
                td.classList.add("cell-editable");
                td.tabIndex = 0;
                td.title = "Click or press Enter to edit";
                td.textContent =
                  meta[col].numeric && typeof row[col] === "number"
                    ? row[col].toFixed(2)
                    : String(row[col]);
                td.addEventListener("click", () =>
                  beginInlineEdit(td, table, row.id, col, Boolean(meta[col].numeric))
                );
                td.addEventListener("keydown", (e) => {
                  if (e.key === "Enter" || e.key === "F2") {
                    e.preventDefault();
                    beginInlineEdit(
                      td,
                      table,
                      row.id,
                      col,
                      Boolean(meta[col].numeric)
                    );
                  }
                });
              } else {
                td.textContent =
                  row[col] === null || row[col] === undefined
                    ? "NULL"
                    : String(row[col]);
              }

              tr.appendChild(td);
            });
            wbGridBody.appendChild(tr);
          });
        }

        if (wbRowCountEl) {
          wbRowCountEl.textContent =
            rows.length + " of " + rawRows.length + " row(s) · " + table;
        }
      }

      function executeCommit() {
        const res = store.commit();
        if (!res.committedCount) return;
        renderWorkbenchGrid();
        if (activeWbTab === "sql") executeWorkbenchSql();
        const ms = (2.3 + res.committedCount * 0.4).toFixed(1);
        showToast(
          "COMMIT; — " + res.committedCount + " change(s) applied in " + ms + " ms"
        );
      }

      function navigateHistory(dir) {
        const entry = dir === "back" ? store.back() : store.forward();
        if (!entry) return;
        if (wbFilter) wbFilter.value = "";
        highlightRowId = entry.filterRowId;
        renderWorkbenchGrid();
      }

      function executeWorkbenchSql() {
        if (!wbSqlEditor || !wbSqlResults) return;
        const result = runMockSql(wbSqlEditor.value, store.tables);
        const isTableEl = wbSqlResults.tagName.toUpperCase() === "TABLE";
        let thead = isTableEl ? wbSqlResults.querySelector("thead") : null;
        let tbody = isTableEl ? wbSqlResults.querySelector("tbody") : null;

        if (isTableEl) {
          if (!thead) {
            thead = document.createElement("thead");
            wbSqlResults.appendChild(thead);
          }
          if (!tbody) {
            tbody = document.createElement("tbody");
            wbSqlResults.appendChild(tbody);
          }
          thead.textContent = "";
          tbody.textContent = "";
        } else {
          wbSqlResults.textContent = "";
        }

        if (result.error) {
          if (isTableEl) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");
            td.className = "wb-sql-error";
            td.textContent = result.error;
            tr.appendChild(td);
            tbody.appendChild(tr);
          } else {
            const errDiv = document.createElement("div");
            errDiv.className = "wb-sql-error";
            errDiv.textContent = result.error;
            wbSqlResults.appendChild(errDiv);
          }
          if (wbSqlMeta) wbSqlMeta.textContent = "Query error";
          return;
        }

        const targetHead = isTableEl ? thead : document.createElement("thead");
        const targetBody = isTableEl ? tbody : document.createElement("tbody");

        const htr = document.createElement("tr");
        result.columns.forEach((col) => {
          const th = document.createElement("th");
          th.scope = "col";
          th.textContent = col;
          htr.appendChild(th);
        });
        targetHead.appendChild(htr);

        result.rows.forEach((r) => {
          const tr = document.createElement("tr");
          result.columns.forEach((col) => {
            const td = document.createElement("td");
            const v = r[col];
            td.textContent =
              v === null || v === undefined
                ? "NULL"
                : typeof v === "object"
                  ? JSON.stringify(v)
                  : String(v);
            tr.appendChild(td);
          });
          targetBody.appendChild(tr);
        });

        if (!isTableEl) {
          const tbl = document.createElement("table");
          tbl.className = "wb-result-table";
          tbl.appendChild(targetHead);
          tbl.appendChild(targetBody);
          wbSqlResults.appendChild(tbl);
        }

        if (wbSqlMeta) {
          wbSqlMeta.textContent =
            result.rows.length +
            " row(s) returned in " +
            result.elapsedMs.toFixed(1) +
            " ms";
        }
      }

      wbTableBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const tbl = btn.dataset.wbTable;
          if (!tbl || tbl === store.activeTable) return;
          if (wbFilter) wbFilter.value = "";
          highlightRowId = null;
          store.jumpTo(tbl, null);
          renderWorkbenchGrid();
        });
      });

      if (wbBack) wbBack.addEventListener("click", () => navigateHistory("back"));
      if (wbFwd) wbFwd.addEventListener("click", () => navigateHistory("fwd"));

      if (wbFilter) {
        wbFilter.addEventListener("input", () => {
          highlightRowId = null;
          renderWorkbenchGrid();
        });
      }

      wbFilterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!wbFilter) return;
          const q = btn.dataset.wbFilter || "";
          if (
            store.activeTable !== "orders" &&
            /\b(status|total_amount|order_number|carrier|dhl)\b/i.test(q)
          ) {
            store.jumpTo("orders", null);
          }
          wbFilterBtns.forEach((b) => b.classList.toggle("active", b === btn));
          wbFilter.value = q;
          highlightRowId = null;
          renderWorkbenchGrid();
        });
      });

      if (wbJsonInput) {
        const setJsonMode = (insert) => {
          if (!wbVimMode) return;
          wbVimMode.textContent = insert ? "-- INSERT --" : "-- NORMAL --";
          wbVimMode.classList.toggle("is-insert", insert);
        };
        const updateJsonCursor = () => {
          if (!wbVimPos) return;
          const pos = wbJsonInput.selectionStart || 0;
          const before = wbJsonInput.value.slice(0, pos).split("\n");
          wbVimPos.textContent =
            "Ln " + before.length + ", Col " + (before[before.length - 1].length + 1);
        };
        setJsonMode(document.activeElement === wbJsonInput);
        wbJsonInput.addEventListener("focus", () => {
          setJsonMode(true);
          updateJsonCursor();
        });
        wbJsonInput.addEventListener("blur", () => {
          setJsonMode(false);
        });
        wbJsonInput.addEventListener("keydown", (e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            setJsonMode(false);
            wbJsonInput.blur();
          }
        });
        wbJsonInput.addEventListener("keyup", updateJsonCursor);
        wbJsonInput.addEventListener("click", updateJsonCursor);
      }

      if (wbJsonApply && wbJsonInput) {
        wbJsonApply.addEventListener("click", () => {
          try {
            const parsed = JSON.parse(wbJsonInput.value);
            if (parsed === null || typeof parsed !== "object") {
              showToast("JSONB payload must be a valid JSON object or array.", true);
              return;
            }
            store.stageEdit("orders", selectedJsonRowId, "metadata", parsed);
            wbJsonInput.value = JSON.stringify(parsed, null, 2);
            renderWorkbenchGrid();
            showToast(
              "Staged JSONB edit for orders#" + selectedJsonRowId + " (:w)"
            );
          } catch (err) {
            showToast("Invalid JSONB: " + err.message, true);
          }
        });
      }

      if (wbCommit) wbCommit.addEventListener("click", executeCommit);

      if (wbReset) {
        wbReset.addEventListener("click", () => {
          store.reset();
          if (wbFilter) wbFilter.value = "";
          highlightRowId = null;
          selectedJsonRowId = 10482;
          loadJsonInspector(selectedJsonRowId);
          renderWorkbenchGrid();
          if (activeWbTab === "sql") executeWorkbenchSql();
          showToast("Workbench reset to initial ecommerce_prod state.");
        });
      }

      if (wbSqlEditor) {
        const setSqlMode = (insert) => {
          if (!wbSqlMode) return;
          wbSqlMode.textContent = insert ? "-- INSERT --" : "-- NORMAL --";
          wbSqlMode.classList.toggle("is-insert", insert);
        };
        if (!wbSqlEditor.value.trim()) {
          wbSqlEditor.value = SQL_PRESETS.ltv;
        }
        setSqlMode(document.activeElement === wbSqlEditor);
        wbSqlEditor.addEventListener("focus", () => {
          setSqlMode(true);
        });
        wbSqlEditor.addEventListener("blur", () => {
          setSqlMode(false);
        });
        wbSqlEditor.addEventListener("keydown", (e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            setSqlMode(false);
            wbSqlEditor.blur();
          } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            executeWorkbenchSql();
          }
        });
      }

      if (wbSqlRun) {
        wbSqlRun.addEventListener("click", executeWorkbenchSql);
      }

      if (wbSqlCmd) {
        wbSqlCmd.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            const val = wbSqlCmd.value.trim().toLowerCase();
            if (val === ":r" || val === ":run" || val === "r" || val === "run") {
              executeWorkbenchSql();
              wbSqlCmd.value = "";
            } else if (val === ":q" || val === ":quit") {
              wbSqlCmd.value = "";
              wbSqlCmd.blur();
            } else if (val) {
              showToast("Unknown SQL command: " + val + " (try :r)", true);
            }
          }
        });
      }

      wbSqlPresets.forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.sqlPreset;
          if (!SQL_PRESETS[key] || !wbSqlEditor) return;
          wbSqlPresets.forEach((b) => b.classList.toggle("active", b === btn));
          wbSqlEditor.value = SQL_PRESETS[key];
          switchWbTab("sql");
        });
      });

      playground.addEventListener("keydown", (e) => {
        if (e.altKey && e.key === "ArrowLeft") {
          e.preventDefault();
          navigateHistory("back");
        } else if (e.altKey && e.key === "ArrowRight") {
          e.preventDefault();
          navigateHistory("fwd");
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
          e.preventDefault();
          executeCommit();
        }
      });

      loadJsonInspector(selectedJsonRowId);
      renderWorkbenchGrid();
    }

    /* 6. Workspace Showcase Deck (#workspace) */
    const workspaceSection = document.getElementById("workspace");
    const viewTabs = workspaceSection
      ? Array.from(workspaceSection.querySelectorAll("[data-view]"))
      : Array.from(document.querySelectorAll(".adw-tab-btn[data-view]"));
    const dockIndicator = workspaceSection
      ? workspaceSection.querySelector(".view-dock-indicator")
      : null;
    const showcaseImg = document.getElementById("showcase-img");
    const showcaseHotspots = document.getElementById("showcase-hotspots");
    const showcasePinText = document.getElementById("showcase-pin-text");
    const hotspotToggle = document.getElementById("hotspot-toggle");
    const showcaseStage = document.getElementById("showcase-stage");
    const showcaseZoom = document.getElementById("showcase-zoom");
    const captionBadge =
      document.getElementById("showcase-badge") ||
      document.getElementById("caption-badge");
    const captionTitle =
      document.getElementById("showcase-title") ||
      document.getElementById("caption-title");
    const captionDesc =
      document.getElementById("showcase-desc") ||
      document.getElementById("caption-desc");
    const captionShortcuts =
      document.getElementById("showcase-chips") ||
      document.getElementById("caption-shortcuts");

    let activeViewKey = "content";
    let hotspotsVisible = true;

    function updateDockIndicator() {
      if (!dockIndicator) return;
      const activeBtn = viewTabs.find((b) => b.dataset.view === activeViewKey);
      if (!activeBtn) return;
      dockIndicator.style.width = activeBtn.offsetWidth + "px";
      dockIndicator.style.transform =
        "translateX(" + activeBtn.offsetLeft + "px)";
    }

    function renderShowcaseChips(chips) {
      if (!captionShortcuts) return;
      captionShortcuts.textContent = "";
      chips.forEach((chip) => {
        const span = document.createElement("span");
        span.className = "shortcut-chip";
        chip.keys.forEach((k, idx) => {
          if (idx > 0) {
            const plus = document.createElement("span");
            plus.textContent = "+";
            span.appendChild(plus);
          }
          const kbd = document.createElement("kbd");
          kbd.textContent = k;
          span.appendChild(kbd);
        });
        const label = document.createElement("span");
        label.textContent = " " + chip.label;
        span.appendChild(label);
        captionShortcuts.appendChild(span);
      });
    }

    function renderHotspots(view) {
      if (!showcaseHotspots) return;
      showcaseHotspots.textContent = "";
      const list = view.hotspots || [];

      const selectPin = (idx) => {
        const pins = showcaseHotspots.querySelectorAll(".hotspot-pin");
        pins.forEach((p, i) => {
          const active = i === idx;
          p.classList.toggle("active", active);
          p.setAttribute("aria-pressed", active ? "true" : "false");
        });
        const h = list[idx];
        if (showcasePinText && h) {
          showcasePinText.textContent = h.label + " — " + h.detail;
        }
      };

      list.forEach((h, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hotspot-pin";
        btn.style.left = h.x + "%";
        btn.style.top = h.y + "%";
        btn.setAttribute("aria-label", h.label + ": " + h.detail);
        btn.setAttribute("aria-pressed", idx === 0 ? "true" : "false");
        if (idx === 0) btn.classList.add("active");

        const num = document.createElement("span");
        num.className = "hotspot-num";
        num.textContent = String(idx + 1);
        btn.appendChild(num);

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          selectPin(idx);
        });
        showcaseHotspots.appendChild(btn);
      });

      if (list.length && showcasePinText) {
        showcasePinText.textContent = list[0].label + " — " + list[0].detail;
      }
    }

    function selectWorkspaceView(viewKey, skipFade) {
      const view = VIEWS[viewKey];
      if (!view) return;
      activeViewKey = viewKey;

      viewTabs.forEach((btn) => {
        const match = btn.dataset.view === viewKey;
        btn.classList.toggle("active", match);
        btn.setAttribute("aria-selected", match ? "true" : "false");
      });

      if (showcaseImg) {
        if (skipFade || isReducedMotion()) {
          setImgWithFallback(showcaseImg, view.src);
          showcaseImg.alt = view.alt;
        } else {
          showcaseImg.style.opacity = "0.4";
          setTimeout(() => {
            setImgWithFallback(showcaseImg, view.src);
            showcaseImg.alt = view.alt;
            showcaseImg.style.opacity = "1";
          }, 80);
        }
      }

      if (showcaseStage) {
        showcaseStage.setAttribute("aria-labelledby", "tab-" + viewKey);
      }
      if (captionBadge) captionBadge.textContent = view.badge;
      if (captionTitle) captionTitle.textContent = view.title;
      if (captionDesc) captionDesc.textContent = view.desc;
      renderShowcaseChips(view.chips);
      renderHotspots(view);
      updateDockIndicator();
    }

    viewTabs.forEach((btn) => {
      btn.addEventListener("click", () => selectWorkspaceView(btn.dataset.view));
    });
    wireTablistArrows(viewTabs, (tab) => selectWorkspaceView(tab.dataset.view));

    if (hotspotToggle && showcaseHotspots) {
      hotspotToggle.addEventListener("click", () => {
        hotspotsVisible = !hotspotsVisible;
        showcaseHotspots.hidden = !hotspotsVisible;
        showcaseHotspots.classList.toggle("is-hidden", !hotspotsVisible);
        hotspotToggle.setAttribute(
          "aria-pressed",
          hotspotsVisible ? "true" : "false"
        );
        hotspotToggle.textContent = hotspotsVisible ? "Pins: On" : "Pins: Off";
      });
    }

    window.addEventListener("resize", updateDockIndicator);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateDockIndicator);
    }
    selectWorkspaceView("content", true);

    /* 7. Gallery Lightbox (#lightbox) */
    const lightbox = document.getElementById("lightbox");
    const lightboxImg = document.getElementById("lightbox-img");
    const lightboxCounter = document.getElementById("lightbox-counter");
    const lightboxCaption = document.getElementById("lightbox-caption");
    const lightboxPrev = document.getElementById("lightbox-prev");
    const lightboxNext = document.getElementById("lightbox-next");
    const lightboxClose = document.getElementById("lightbox-close");

    let lightboxIndex = 0;
    let lightboxReturnFocus = null;

    function renderLightboxSlide(idx) {
      lightboxIndex = (idx + VIEW_ORDER.length) % VIEW_ORDER.length;
      const key = VIEW_ORDER[lightboxIndex];
      const view = VIEWS[key];
      if (!view) return;
      if (lightboxImg) {
        setImgWithFallback(lightboxImg, view.src);
        lightboxImg.alt = view.alt;
      }
      if (lightboxCounter) {
        lightboxCounter.textContent =
          lightboxIndex + 1 + " / " + VIEW_ORDER.length;
      }
      if (lightboxCaption) {
        lightboxCaption.textContent = view.badge + " — " + view.title;
      }
    }

    function openLightbox(idx) {
      if (!lightbox) return;
      lightboxReturnFocus = document.activeElement;
      renderLightboxSlide(idx);
      lightbox.hidden = false;
      lightbox.classList.add("open", "is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      if (lightboxClose) lightboxClose.focus();
    }

    function closeLightbox() {
      if (!lightbox || !isElementVisible(lightbox)) return;
      lightbox.hidden = true;
      lightbox.classList.remove("open", "is-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lightboxReturnFocus && typeof lightboxReturnFocus.focus === "function") {
        lightboxReturnFocus.focus();
      }
    }

    if (showcaseZoom) {
      showcaseZoom.addEventListener("click", () => {
        openLightbox(VIEW_ORDER.indexOf(activeViewKey));
      });
    }
    if (showcaseImg) {
      showcaseImg.addEventListener("click", () => {
        openLightbox(VIEW_ORDER.indexOf(activeViewKey));
      });
    }
    if (lightboxPrev) {
      lightboxPrev.addEventListener("click", () =>
        renderLightboxSlide(lightboxIndex - 1)
      );
    }
    if (lightboxNext) {
      lightboxNext.addEventListener("click", () =>
        renderLightboxSlide(lightboxIndex + 1)
      );
    }
    if (lightboxClose) {
      lightboxClose.addEventListener("click", closeLightbox);
    }
    if (lightbox) {
      lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox || e.target.closest("[data-close-lightbox]")) {
          closeLightbox();
        }
      });
      lightbox.addEventListener("keydown", (e) => {
        trapFocus(lightbox, e);
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          renderLightboxSlide(lightboxIndex - 1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          renderLightboxSlide(lightboxIndex + 1);
        }
      });
    }

    /* 8. Interactive Schema Reorder Demo */
    const schemaList = document.getElementById("schema-col-list");
    const schemaSqlCode = document.getElementById("schema-sql-code");
    const dialectBtns = Array.from(
      document.querySelectorAll("[data-schema-dialect]")
    );
    const schemaColumns = ["order_number", "status", "total_amount"];
    const schemaTypes = {
      order_number: "VARCHAR(32)",
      status: "ENUM",
      total_amount: "NUMERIC(10,2)",
    };
    let schemaDialect = "pg";

    function renderSchemaDemo() {
      if (schemaList) {
        schemaList.textContent = "";
        schemaColumns.forEach((col, idx) => {
          const item = document.createElement("li");
          item.className = "schema-col-item";

          const info = document.createElement("span");
          info.className = "schema-col-name";
          info.textContent = col;

          const typeBadge = document.createElement("span");
          typeBadge.className = "schema-col-type";
          typeBadge.textContent = schemaTypes[col] || "TEXT";

          const controls = document.createElement("span");
          controls.className = "schema-col-actions";

          const upBtn = document.createElement("button");
          upBtn.type = "button";
          upBtn.className = "schema-move-btn";
          upBtn.textContent = "↑";
          upBtn.disabled = idx === 0;
          upBtn.setAttribute("aria-label", "Move " + col + " up");
          upBtn.addEventListener("click", () => {
            if (idx === 0) return;
            const tmp = schemaColumns[idx - 1];
            schemaColumns[idx - 1] = schemaColumns[idx];
            schemaColumns[idx] = tmp;
            renderSchemaDemo();
          });

          const downBtn = document.createElement("button");
          downBtn.type = "button";
          downBtn.className = "schema-move-btn";
          downBtn.textContent = "↓";
          downBtn.disabled = idx === schemaColumns.length - 1;
          downBtn.setAttribute("aria-label", "Move " + col + " down");
          downBtn.addEventListener("click", () => {
            if (idx >= schemaColumns.length - 1) return;
            const tmp = schemaColumns[idx + 1];
            schemaColumns[idx + 1] = schemaColumns[idx];
            schemaColumns[idx] = tmp;
            renderSchemaDemo();
          });

          controls.appendChild(upBtn);
          controls.appendChild(downBtn);
          item.appendChild(info);
          item.appendChild(typeBadge);
          item.appendChild(controls);
          schemaList.appendChild(item);
        });
      }

      if (schemaSqlCode) {
        schemaSqlCode.textContent = generateReorderSql(
          schemaDialect,
          schemaColumns
        );
      }
    }

    dialectBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        schemaDialect = btn.dataset.schemaDialect || "pg";
        dialectBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        renderSchemaDemo();
      });
    });

    if (schemaList || schemaSqlCode) renderSchemaDemo();

    /* 9. Distro Installer Tabs & Clipboard Copy */
    const distroTabs = Array.from(document.querySelectorAll("[data-distro]"));
    const distroPanels = Array.from(document.querySelectorAll(".distro-panel"));

    function selectDistro(target) {
      distroTabs.forEach((t) => {
        const active = t.dataset.distro === target;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      distroPanels.forEach((panel) => {
        const active =
          panel.dataset.distroPanel === target ||
          panel.id === "dpanel-" + target ||
          panel.id === "distro-" + target;
        panel.classList.toggle("active", active);
        panel.hidden = !active;
      });
    }

    distroTabs.forEach((tab) => {
      tab.addEventListener("click", () => selectDistro(tab.dataset.distro));
    });
    wireTablistArrows(distroTabs, (tab) => selectDistro(tab.dataset.distro));

    function copyTextFallback(text) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (_) {
        ok = false;
      }
      document.body.removeChild(ta);
      return ok;
    }

    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const text = btn.getAttribute("data-copy");
        if (!text) return;
        let copied = false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(text);
            copied = true;
          } catch (_) {
            copied = copyTextFallback(text);
          }
        } else {
          copied = copyTextFallback(text);
        }
        if (!copied) return;

        const labelEl = btn.querySelector(".copy-label") || btn;
        const original = btn.dataset.origLabel || labelEl.textContent;
        btn.dataset.origLabel = original;
        btn.classList.add("is-copied", "copied");
        labelEl.textContent = "Copied!";
        clearTimeout(btn._copyTimer);
        btn._copyTimer = setTimeout(() => {
          btn.classList.remove("is-copied", "copied");
          labelEl.textContent = original;
        }, 1800);
      });
    });

    /* 10. Interactive Tactile Keycap Deck (#shortcuts) */
    const shortcutsSection = document.getElementById("shortcuts");
    const shortcutFilterBtns = Array.from(
      document.querySelectorAll("[data-shortcut-filter]")
    );
    const keycapCards = Array.from(document.querySelectorAll(".keycap-card"));

    function flashKeycap(card) {
      if (!card) return;
      card.classList.add("is-pressed");
      clearTimeout(card._pressTimer);
      card._pressTimer = setTimeout(() => {
        card.classList.remove("is-pressed");
      }, 220);
    }

    shortcutFilterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.dataset.shortcutFilter || "all";
        shortcutFilterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        keycapCards.forEach((card) => {
          const cat =
            card.dataset.group ||
            card.dataset.shortcutCategory ||
            card.dataset.category ||
            "";
          const show = filter === "all" || cat === filter;
          card.hidden = !show;
          card.classList.toggle("is-hidden", !show);
        });
      });
    });

    keycapCards.forEach((card) => {
      if (!card.hasAttribute("tabindex") && card.tagName.toUpperCase() !== "BUTTON") {
        card.tabIndex = 0;
      }
      card.addEventListener("click", () => flashKeycap(card));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
          e.preventDefault();
          flashKeycap(card);
        }
      });
    });

    function matchShortcutKeycap(e) {
      if (
        !shortcutsSection ||
        !keycapCards.length ||
        !isNearViewport(shortcutsSection, 80) ||
        isEditableTarget(e.target)
      ) {
        return;
      }
      let combo = null;
      const lowerKey = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && lowerKey === "s") combo = "ctrl+s";
      else if (e.altKey && e.key === "ArrowLeft") combo = "alt+arrowleft";
      else if (e.altKey && e.key === "ArrowRight") combo = "alt+arrowright";
      else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") combo = "ctrl+enter";
      else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === ":") combo = ":";
      else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === "Escape") combo = "escape";
      else if (!e.ctrlKey && !e.metaKey && !e.altKey && lowerKey === "v") combo = "v";
      else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === ">") combo = ">";
      if (!combo) return;

      keycapCards.forEach((card) => {
        const keyAttr = (
          card.dataset.hotkey ||
          card.dataset.shortcutKey ||
          ""
        ).toLowerCase();
        const kbdText = Array.from(card.querySelectorAll("kbd"))
          .map((k) => k.textContent.trim().toLowerCase())
          .join("+");
        const normalized = kbdText
          .replace("←", "arrowleft")
          .replace("→", "arrowright");
        if (keyAttr === combo || normalized === combo) {
          flashKeycap(card);
        }
      });
    }

    /* 11. Global Vim Command Palette (#vim-palette) */
    const palette = document.getElementById("vim-palette");
    const paletteInput =
      document.getElementById("vim-palette-input") ||
      (palette && palette.querySelector("input"));
    const paletteList =
      document.getElementById("vim-palette-list") ||
      (palette && palette.querySelector('[role="listbox"], ul'));
    const headerVimMode = document.getElementById("header-vim-mode");
    const paletteTriggers = Array.from(
      document.querySelectorAll("#cmd-trigger, [data-open-palette]")
    );

    let filteredCommands = PALETTE_COMMANDS.slice();
    let paletteActiveIndex = 0;
    let paletteReturnFocus = null;

    function scrollToSelector(sel) {
      const el = document.querySelector(sel);
      if (!el) return;
      el.scrollIntoView({
        behavior: isReducedMotion() ? "auto" : "smooth",
        block: "start",
      });
    }

    function closePalette() {
      if (!palette || !isElementVisible(palette)) return;
      palette.hidden = true;
      palette.classList.remove("open", "is-open");
      palette.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (headerVimMode) headerVimMode.textContent = "-- NORMAL --";
      if (paletteReturnFocus && typeof paletteReturnFocus.focus === "function") {
        paletteReturnFocus.focus();
      }
    }

    function runPaletteCommand(cmdObj, rawInput) {
      closePalette();
      if (!cmdObj) return;
      const cleanedRaw = String(rawInput || "")
        .trim()
        .replace(/^:+/, "")
        .trim()
        .toLowerCase();

      switch (cmdObj.type) {
        case "section":
          scrollToSelector(cmdObj.target);
          break;
        case "view":
          selectWorkspaceView(cmdObj.target);
          scrollToSelector("#workspace");
          break;
        case "distro":
          selectDistro(cmdObj.target);
          scrollToSelector("#installation");
          break;
        case "theme":
          if (cleanedRaw === "light") applyTheme("light");
          else if (cleanedRaw === "dark") applyTheme("dark");
          else
            applyTheme(
              document.documentElement.dataset.theme === "light"
                ? "dark"
                : "light"
            );
          break;
        case "external":
          window.open(cmdObj.target, "_blank", "noopener,noreferrer");
          break;
        case "close":
        default:
          break;
      }
    }

    function renderPaletteList(scrollActive) {
      if (!paletteList) return;
      paletteList.textContent = "";
      if (!filteredCommands.length) {
        const empty = document.createElement("li");
        empty.className = "palette-empty";
        empty.textContent = "No matching command.";
        paletteList.appendChild(empty);
        return;
      }

      let activeItem = null;
      filteredCommands.forEach((cmd, idx) => {
        const li = document.createElement("li");
        li.className = "palette-item";
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", idx === paletteActiveIndex ? "true" : "false");
        if (idx === paletteActiveIndex) {
          li.classList.add("active", "is-selected");
          activeItem = li;
        }

        const cmdSpan = document.createElement("span");
        cmdSpan.className = "palette-cmd";
        cmdSpan.textContent = cmd.cmd;

        const descSpan = document.createElement("span");
        descSpan.className = "palette-desc";
        descSpan.textContent = cmd.desc;

        li.appendChild(cmdSpan);
        li.appendChild(descSpan);

        li.addEventListener("mouseenter", () => {
          paletteActiveIndex = idx;
          renderPaletteList(false);
        });
        li.addEventListener("click", () => {
          runPaletteCommand(cmd, paletteInput ? paletteInput.value : "");
        });

        paletteList.appendChild(li);
      });

      if (scrollActive && activeItem && typeof activeItem.scrollIntoView === "function") {
        activeItem.scrollIntoView({ block: "nearest" });
      }
    }

    function openPalette(initialText) {
      if (!palette) return;
      paletteReturnFocus = document.activeElement;
      palette.hidden = false;
      palette.classList.add("open", "is-open");
      palette.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      if (headerVimMode) headerVimMode.textContent = "-- COMMAND --";

      if (paletteInput) {
        const hasColonPrefix = Boolean(palette.querySelector(".vim-colon"));
        paletteInput.value =
          initialText !== undefined ? initialText : hasColonPrefix ? "" : ":";
        filteredCommands = filterCommands(PALETTE_COMMANDS, paletteInput.value);
        paletteActiveIndex = 0;
        renderPaletteList();
        paletteInput.focus();
        paletteInput.setSelectionRange(
          paletteInput.value.length,
          paletteInput.value.length
        );
      }
    }

    paletteTriggers.forEach((btn) => {
      btn.addEventListener("click", () => openPalette());
    });

    if (palette) {
      palette.addEventListener("click", (e) => {
        if (e.target === palette || e.target.closest("[data-close-palette], #vim-palette-close")) {
          closePalette();
        }
      });
      palette.addEventListener("keydown", (e) => {
        trapFocus(palette, e);
        if (e.key === "ArrowDown") {
          e.preventDefault();
          if (filteredCommands.length) {
            paletteActiveIndex = (paletteActiveIndex + 1) % filteredCommands.length;
            renderPaletteList(true);
          }
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          if (filteredCommands.length) {
            paletteActiveIndex =
              (paletteActiveIndex - 1 + filteredCommands.length) %
              filteredCommands.length;
            renderPaletteList(true);
          }
        } else if (e.key === "Enter") {
          e.preventDefault();
          runPaletteCommand(
            filteredCommands[paletteActiveIndex],
            paletteInput ? paletteInput.value : ""
          );
        }
      });
    }

    if (paletteInput) {
      paletteInput.addEventListener("input", () => {
        filteredCommands = filterCommands(PALETTE_COMMANDS, paletteInput.value);
        paletteActiveIndex = 0;
        renderPaletteList();
      });
    }

    modalCallbacks.isAnyOpen = () =>
      isElementVisible(palette) || isElementVisible(lightbox);

    /* Global Keyboard Handling */
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (isElementVisible(palette)) {
          e.preventDefault();
          closePalette();
          return;
        }
        if (isElementVisible(lightbox)) {
          e.preventDefault();
          closeLightbox();
          return;
        }
        if (mobileDrawer && !mobileDrawer.hidden) {
          e.preventDefault();
          setMobileDrawer(false);
          if (mobileMenuBtn) mobileMenuBtn.focus();
          return;
        }
      }

      if (modalCallbacks.isAnyOpen()) return;

      if (!isEditableTarget(e.target)) {
        matchShortcutKeycap(e);
      }

      if (e.key === ":" && !e.ctrlKey && !e.metaKey && !e.altKey && !isEditableTarget(e.target)) {
        e.preventDefault();
        openPalette();
        return;
      }

      if (
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !isEditableTarget(e.target) &&
        /^[1-6]$/.test(e.key) &&
        isNearViewport(workspaceSection, 240)
      ) {
        const idx = parseInt(e.key, 10) - 1;
        if (VIEW_ORDER[idx]) {
          selectWorkspaceView(VIEW_ORDER[idx]);
        }
      }
    });

    /* 12. Scroll Reveal ([data-reveal]) & Bento Spotlight */
    const bentoCards = Array.from(document.querySelectorAll(".bento-card"));
    if (
      bentoCards.length &&
      window.matchMedia &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      bentoCards.forEach((card) => {
        card.addEventListener("pointermove", (e) => {
          if (e.pointerType === "touch" || isReducedMotion()) return;
          const rect = card.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          card.style.setProperty("--mx", (e.clientX - rect.left).toFixed(1) + "px");
          card.style.setProperty("--my", (e.clientY - rect.top).toFixed(1) + "px");
        });
      });
    }

    const revealEls = Array.from(document.querySelectorAll("[data-reveal]"));
    if (revealEls.length) {
      if (isReducedMotion() || !("IntersectionObserver" in window)) {
        revealEls.forEach((el) => el.classList.add("is-visible"));
      } else {
        const revealObserver = new IntersectionObserver(
          (entries, obs) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                obs.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.12 }
        );
        revealEls.forEach((el) => revealObserver.observe(el));
      }
    }
  });
})(typeof globalThis !== "undefined" ? globalThis : this);
