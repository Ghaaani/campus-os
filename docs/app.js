// CampusOS: a register that lives in one browser. No server, no accounts.
const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

const KEY = "campus.register.1";
const START = "2026-12-15";
const PROGRAMS = ["Design", "Software"];
const BLANK = "Unmarked";
const MARKS = { P: "Present", L: "Late", A: "Absent" };
const letter = (mark) =>
  Object.keys(MARKS).find((k) => MARKS[k] === mark) || "";
const money = (n) => n.toLocaleString("en-US");

/* ---------- dates: plain YYYY-MM-DD strings, read at midday UTC ---------- */
const at = (day) => new Date(day + "T12:00:00Z");
const shift = (day, n) => {
  const d = at(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const say = (day, options) =>
  at(day).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });
// Monday to Saturday, and Sunday only when it is the chosen day.
function weekOf(day) {
  const n = at(day).getUTCDay();
  const monday = shift(day, n ? 1 - n : -6);
  return Array.from({ length: n ? 6 : 7 }, (_, i) => shift(monday, i));
}

/* ---------- records ---------- */
// Six earlier school days, one letter each, so the week has some history.
const PAST = [
  "2026-12-08",
  "2026-12-09",
  "2026-12-10",
  "2026-12-11",
  "2026-12-12",
  "2026-12-14",
];
const seed = () =>
  [
    ["PPPPPP", "P", 1500],
    ["PPLPPP", "P", 2500],
    ["LPPAPP", "L", 1250],
    ["PAPPLA", "A", 1750],
    ["PPPPPP", "", 2500],
    ["PPPLPP", "P", 1500],
    ["AAPPPL", "", 0],
    ["PPAA", "", 1250],
  ].map(([past, today, initial], i) => {
    const attendance = {};
    [...past].forEach((k, d) => (attendance[PAST[d]] = MARKS[k]));
    if (today) attendance[START] = MARKS[today];
    return {
      id: "ST-" + (101 + i),
      program: PROGRAMS[i % 2],
      fee: 2500,
      initial,
      archived: i === 7,
      log: [],
      attendance,
    };
  });

const whole = (n) => Number.isInteger(n) && n >= 0;
const valid = (list) =>
  Array.isArray(list) &&
  list.length > 0 &&
  new Set(list.map((r) => r?.id)).size === list.length &&
  list.every(
    (r) =>
      /^ST-\d+$/.test(r?.id) &&
      PROGRAMS.includes(r.program) &&
      whole(r.fee) &&
      whole(r.initial) &&
      Array.isArray(r.log) &&
      r.log.every((l) => whole(l?.amount) && typeof l.date === "string") &&
      r.attendance &&
      typeof r.attendance === "object",
  );

let records = seed();
let notice = "";
try {
  const saved = localStorage.getItem(KEY);
  if (saved) {
    const list = JSON.parse(saved);
    if (valid(list)) records = list;
    else notice = "Saved data could not be read, so the examples are back";
  }
} catch (error) {
  if (error instanceof SyntaxError)
    notice = "Saved data could not be read, so the examples are back";
  else sessionOnly();
}
let selected = records[0].id;
let bulk = null;

function sessionOnly() {
  $("store").textContent =
    "This browser blocks storage. Changes last until you close the tab.";
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(records));
  } catch {
    sessionOnly();
  }
}

const day = () => $("date").value || START;
const archived = () => $("archive").value === "archive";
const rowsNow = () =>
  records.filter(
    (r) =>
      r.archived === archived() &&
      (!$("cohort").value || r.program === $("cohort").value),
  );
const paid = (r) => r.initial + r.log.reduce((sum, l) => sum + l.amount, 0);
const due = (r) => Math.max(0, r.fee - paid(r));
const mark = (r, d = day()) =>
  Object.values(MARKS).includes(r.attendance[d]) ? r.attendance[d] : BLANK;
const attends = (r, d) => ["Present", "Late"].includes(mark(r, d));

/* ---------- small feedback ---------- */
let timer;
function toast(message, undo) {
  const box = $("toast");
  box.textContent = message;
  if (undo) {
    const b = document.createElement("button");
    b.textContent = "Undo";
    b.onclick = () => {
      box.hidden = true;
      undo();
    };
    box.append(b);
  }
  box.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (box.hidden = true), undo ? 7000 : 3000);
}
const copy = () => JSON.parse(JSON.stringify(records));
function restore(list) {
  records = list;
  bulk = null;
  save();
  render();
}

/* ---------- drawing ---------- */
const tag = (m) =>
  m === BLANK
    ? '<span class="dot" role="img" aria-label="Unmarked"></span>'
    : `<span class="tag ${m.toLowerCase()}" role="img" aria-label="${m}" title="${m}">${letter(m)}</span>`;

function render() {
  const back = document.activeElement?.dataset?.focus;
  const rows = rowsNow();
  const today = day();
  const week = weekOf(today);
  if (!rows.some((r) => r.id === selected)) selected = rows[0]?.id;

  const here = rows.filter((r) => attends(r)).length;
  const blank = rows.filter((r) => mark(r) === BLANK).length;
  $("dayname").textContent = say(today, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  $("status").textContent = archived() ? "Archived" : "Active students";
  $("number").textContent = rows.length;
  $("rate").textContent = rows.length
    ? Math.round((here * 100) / rows.length) + "%"
    : "–";
  $("due").textContent = money(rows.reduce((sum, r) => sum + due(r), 0));
  $("summary").textContent = !rows.length
    ? ""
    : blank
      ? `${blank} of ${rows.length} still unmarked`
      : `All ${rows.length} marked`;
  $("all").disabled = !blank || archived();
  $("undo").hidden = !bulk;
  $("csv").disabled = !rows.length;

  $("days").innerHTML =
    '<tr><th scope="col" class="who">Student</th>' +
    week
      .map((d) => {
        const on = d === today;
        return `<th scope="col" class="${on ? "now" : "other"}"><button data-day="${d}" data-focus="day-${d}" ${on ? 'aria-current="date"' : ""} aria-label="${say(d, { weekday: "long", day: "numeric", month: "long" })}"><b>${say(d, { weekday: "short" })}</b> ${say(d, { day: "numeric" })}</button></th>`;
      })
      .join("") +
    '<th scope="col" class="sum">Due, MAD</th></tr>';

  $("list").innerHTML =
    rows
      .map((r) => {
        const m = mark(r);
        const cells = week
          .map((d) =>
            d !== today
              ? `<td class="other">${tag(mark(r, d))}</td>`
              : `<td class="now"><div class="marks" role="group" aria-label="Attendance for ${r.id}">${Object.entries(
                  MARKS,
                )
                  .map(
                    ([k, name]) =>
                      `<button data-mark="${r.id}" data-value="${name}" data-focus="${r.id}-${k}" class="${name.toLowerCase()}" aria-pressed="${m === name}" aria-label="${name}" ${archived() ? "disabled" : ""}>${k}</button>`,
                  )
                  .join("")}</div></td>`,
          )
          .join("");
        return `<tr data-row="${r.id}" class="${r.id === selected ? "on" : ""}"><th scope="row" class="who"><button data-student="${r.id}" data-focus="${r.id}" aria-pressed="${r.id === selected}"><b>${r.id}</b><span>${r.program}</span></button></th>${cells}<td class="sum">${due(r) ? money(due(r)) : '<span class="settled">Settled</span>'}</td></tr>`;
      })
      .join("") ||
    `<tr><td class="empty" colspan="${week.length + 2}"><b>No records here</b>${archived() ? "Archived students appear in this list." : "Enroll a student or choose another program."}</td></tr>`;

  $("foot").innerHTML = rows.length
    ? '<tr><th scope="row" class="who">Attending</th>' +
      week
        .map((d) => {
          const known = rows.some((r) => mark(r, d) !== BLANK);
          const pct = Math.round(
            (rows.filter((r) => attends(r, d)).length * 100) / rows.length,
          );
          return `<td class="${d === today ? "now" : "other"}">${known ? pct + "%" : "–"}</td>`;
        })
        .join("") +
      `<td class="sum">${$("due").textContent}</td></tr>`
    : "";

  detail(rows.find((r) => r.id === selected));
  if (back) document.querySelector(`[data-focus="${back}"]`)?.focus();
}

function detail(r) {
  const box = $("detail");
  if (!r) {
    box.innerHTML = '<p class="none">Choose a student to see the record.</p>';
    return;
  }
  const typed = $("amount")?.dataset.id === r.id ? $("amount").value : "";
  const marked = Object.keys(r.attendance)
    .filter((d) => d <= day() && mark(r, d) !== BLANK)
    .sort()
    .slice(-7);
  const seen = marked.filter((d) => attends(r, d)).length;
  const share = r.fee ? Math.min(100, (paid(r) * 100) / r.fee) : 100;
  box.innerHTML = `
    <div class="name"><div><h2>${r.id}</h2><p>${r.program}${r.archived ? ", archived" : ""}</p></div>
      <button id="toggle" data-focus="toggle">${r.archived ? "Reactivate" : "Archive"}</button></div>
    <section><h3>Attendance</h3>
      ${
        marked.length
          ? `<p>Attended ${seen} of the last ${marked.length} marked ${marked.length === 1 ? "day" : "days"}</p><ol class="trail">${marked
              .map(
                (d) =>
                  `<li>${tag(mark(r, d))}<small>${say(d, { day: "numeric", month: "short" })}</small></li>`,
              )
              .join("")}</ol>`
          : "<p>No marks up to this date.</p>"
      }</section>
    <section><h3>Fees</h3>
      <p class="owe"><b>${money(due(r))}</b> MAD outstanding of ${money(r.fee)}</p>
      <div class="meter" role="img" aria-label="${Math.round(share)}% of the fee is covered"><i style="width:${share}%"></i></div>
      <table class="ledger"><tbody><tr><th scope="row">Opening credit</th><td>${money(r.initial)}</td></tr>${r.log
        .map(
          (l) =>
            `<tr><th scope="row">Credit, ${esc(/^\d{4}-\d\d-\d\d$/.test(l.date) ? say(l.date, { day: "numeric", month: "short" }) : l.date)}</th><td>+ ${money(l.amount)}</td></tr>`,
        )
        .join("")}</tbody></table>
      ${
        !r.archived && due(r)
          ? `<form id="payment" novalidate><label for="amount">Simulate a credit, in MAD</label><div class="join"><input id="amount" data-id="${r.id}" data-focus="amount" type="number" inputmode="numeric" min="1" max="${due(r)}" step="1" placeholder="1 to ${money(due(r))}" value="${esc(typed)}" aria-describedby="problem"><button data-focus="credit">Record</button></div><p id="problem" class="problem" role="alert"></p></form>`
          : ""
      }
      ${r.log.length && !r.archived ? '<button id="reverse" class="quiet" data-focus="reverse">Undo last credit</button>' : ""}
      <p class="fine">No money moves. Credits use the date chosen above.</p></section>`;

  if ($("payment")) {
    $("amount").oninput = () => {
      $("problem").textContent = "";
      $("amount").removeAttribute("aria-invalid");
    };
    $("payment").onsubmit = (e) => {
      e.preventDefault();
      const amount = Number($("amount").value);
      if (!Number.isInteger(amount) || amount < 1 || amount > due(r)) {
        $("problem").textContent =
          `Enter a whole number from 1 to ${money(due(r))}.`;
        $("amount").setAttribute("aria-invalid", "true");
        $("amount").focus();
        return;
      }
      $("amount").value = "";
      r.log.push({ date: day(), amount });
      save();
      render();
      ($("amount") || $("detail")).focus();
      toast(`${money(amount)} MAD credited to ${r.id}`);
    };
  }
  if ($("reverse"))
    $("reverse").onclick = () => {
      const last = r.log.pop();
      save();
      render();
      toast(`Credit of ${money(last.amount)} MAD removed`);
    };
  $("toggle").onclick = () => {
    const before = copy();
    r.archived = !r.archived;
    bulk = null;
    save();
    render();
    toast(`${r.id} ${r.archived ? "archived" : "is active again"}`, () =>
      restore(before),
    );
  };
}

/* ---------- actions ---------- */
function setMark(id, value) {
  const r = rowsNow().find((x) => x.id === id);
  if (!r || r.archived) return;
  // Pressing the current mark again clears it.
  if (mark(r) === value) delete r.attendance[day()];
  else r.attendance[day()] = value;
  selected = id;
  bulk = null;
  save();
  render();
}
$("register").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.mark) setMark(b.dataset.mark, b.dataset.value);
  if (b.dataset.day) go(b.dataset.day);
  if (b.dataset.student) {
    selected = b.dataset.student;
    render();
    if (matchMedia("(max-width: 900px)").matches) {
      $("detail").scrollIntoView({ block: "start" });
      $("detail").focus({ preventScroll: true });
    }
  }
});
// Roll call from the keyboard: one letter per student, then on to the next.
$("list").addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const row = e.target.closest("tr[data-row]");
  if (!row) return;
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  const value = MARKS[e.key.toUpperCase()];
  if (!step && !value) return;
  e.preventDefault();
  const ids = rowsNow().map((r) => r.id);
  const id = row.dataset.row;
  if (value && !archived()) {
    const r = records.find((x) => x.id === id);
    if (mark(r) !== value) setMark(id, value);
  }
  const next = ids[ids.indexOf(id) + (step || 1)] || id;
  selected = next;
  render();
  document.querySelector(`[data-focus="${next}"]`)?.focus();
});

function go(d) {
  $("date").value = d;
  bulk = null;
  render();
}
$("prev").onclick = () => go(shift(day(), -1));
$("following").onclick = () => go(shift(day(), 1));
for (const id of ["date", "archive", "cohort"])
  $(id).onchange = () => {
    if (!$("date").value) $("date").value = START;
    bulk = null;
    render();
  };

$("all").onclick = () => {
  if (archived()) return;
  const list = rowsNow().filter((r) => mark(r) === BLANK);
  if (!list.length) return;
  list.forEach((r) => (r.attendance[day()] = MARKS.P));
  bulk = { day: day(), ids: list.map((r) => r.id) };
  save();
  render();
  toast(`${list.length} marked present. Existing marks were kept.`);
};
$("undo").onclick = () => {
  if (!bulk) return;
  records
    .filter((r) => bulk.ids.includes(r.id))
    .forEach((r) => delete r.attendance[bulk.day]);
  bulk = null;
  save();
  render();
  $("all").focus();
};

$("new").onclick = () => $("enroll").showModal();
$("cancel").onclick = () => $("enroll").close();
$("add").onsubmit = (e) => {
  e.preventDefault();
  const fee = Number($("fee").value);
  if (!Number.isInteger(fee) || fee < 1 || fee > 100000) return;
  const before = copy();
  const r = {
    id: "ST-" + (Math.max(...records.map((x) => +x.id.slice(3))) + 1),
    program: $("program").value,
    fee,
    initial: 0,
    archived: false,
    log: [],
    attendance: {},
  };
  records.push(r);
  selected = r.id;
  $("archive").value = "active";
  if ($("cohort").value && $("cohort").value !== r.program)
    $("cohort").value = "";
  bulk = null;
  save();
  $("enroll").close();
  render();
  toast(`${r.id} enrolled in ${r.program}`, () => restore(before));
};

$("csv").onclick = () => {
  const lines = rowsNow().map((r) =>
    [
      day(),
      r.id,
      r.program,
      r.archived ? "archived" : "active",
      mark(r),
      r.fee,
      paid(r),
      due(r),
    ].join(","),
  );
  const head = "date,id,program,status,attendance,fee_mad,credited_mad,due_mad";
  const url = URL.createObjectURL(
    new Blob([[head, ...lines].join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `register-${day()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast(`${lines.length} ${lines.length === 1 ? "row" : "rows"} exported`);
};
$("reset").onclick = () => {
  const before = copy();
  records = seed();
  selected = records[0].id;
  $("cohort").value = "";
  $("archive").value = "active";
  $("date").value = START;
  bulk = null;
  save();
  render();
  toast("The example register is back", () => restore(before));
};

$("date").value = START;
render();
if (notice) toast(notice);
