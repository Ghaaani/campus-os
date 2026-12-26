const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
let timer;
function toast(message) {
  $("toast").textContent = message;
  $("toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").hidden = true), 2800);
}
function download(name, body, mime = "application/json") {
  const a = document.createElement("a"),
    url = URL.createObjectURL(new Blob([body], { type: mime }));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

const key = "campus.register.1",
  start = "2026-12-15",
  marks = ["Unmarked", "Present", "Late", "Absent"];
const money = (n) => n.toLocaleString("en-US");
const make = (i, program, fee, initial = 0, mark = "Unmarked") => ({
  id: "ST-" + (101 + i),
  program,
  fee,
  initial,
  archived: false,
  log: [],
  attendance: { [start]: mark },
});
const seed = () =>
  [
    "Present",
    "Present",
    "Late",
    "Absent",
    "Unmarked",
    "Present",
    "Unmarked",
    "Unmarked",
  ].map((m, i) => {
    let entry = make(
      i,
      i % 2 ? "Software" : "Design",
      2500,
      [1500, 2500, 1250, 1750, 2500, 1500, 0, 1250][i],
      m,
    );
    entry.archived = i === 7;
    return entry;
  });
let records = seed(),
  selected = records[0].id,
  bulk = null;
try {
  records = JSON.parse(localStorage.getItem(key)) || records;
} catch {
  $("store").textContent = "Session only";
}
$("date").value = start;
const day = () => $("date").value || start;
const archived = () => $("archive").value === "archive";
const filtered = () =>
  records.filter(
    (r) =>
      r.archived === archived() &&
      (!$("cohort").value || r.program === $("cohort").value),
  );
const paid = (r) => r.initial + r.log.reduce((a, b) => a + b.amount, 0);
const due = (r) => r.fee - paid(r);
const mark = (r) => r.attendance[day()] || marks[0];
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(records));
  } catch {
    $("store").textContent = "Session only";
  }
}
function render() {
  const rows = filtered(),
    total = rows.length,
    blank = rows.filter((r) => mark(r) === marks[0]).length;
  if (!rows.some((r) => r.id === selected)) selected = rows[0]?.id;
  const attended = rows.filter((r) =>
    ["Present", "Late"].includes(mark(r)),
  ).length;
  const pct = total ? Math.round((attended * 100) / total) : 0;
  $("status").textContent = archived() ? "Archived" : "Active students";
  $("number").textContent = total;
  $("rate").textContent = total ? pct + "%" : "—";
  $("ring").style.setProperty("--arc", pct + "%");
  $("due").textContent = money(rows.reduce((s, r) => s + due(r), 0));
  $("summary").textContent =
    attended + " of " + total + " attending · " + blank + " unmarked";
  $("all").disabled = !blank || archived();
  $("undo").hidden = !bulk;
  $("csv").disabled = !total;
  $("list").innerHTML =
    rows
      .map(
        (r) =>
          '<div class="line ' +
          (r.id === selected ? "on" : "") +
          '"><button data-student="' +
          esc(r.id) +
          '" aria-pressed="' +
          (r.id === selected) +
          '"><span class="icon">' +
          esc(r.program[0]) +
          "</span><span>" +
          esc(r.id) +
          '<small class="block">' +
          esc(r.program) +
          '</small></span></button><select aria-label="Attendance for ' +
          esc(r.id) +
          '" data-mark="' +
          esc(r.id) +
          '" class="' +
          mark(r).toLowerCase() +
          '" ' +
          (archived() ? "disabled" : "") +
          ">" +
          marks
            .map(
              (m) =>
                "<option " +
                (m === mark(r) ? "selected" : "") +
                ">" +
                m +
                "</option>",
            )
            .join("") +
          '</select><span class="balance amt ' +
          (due(r) ? "" : "good") +
          '">' +
          (due(r) ? money(due(r)) : "Settled") +
          "</span></div>",
      )
      .join("") || '<p class="mt">No records for this selection.</p>';
  const r = rows.find((r) => r.id === selected);
  $("detail").hidden = !r;
  if (!r) return;
  $("detail").innerHTML =
    '<div class="row"><div class="eyebrow">Student record</div><span class="badge">' +
    esc(r.program) +
    "</span></div><h2>" +
    esc(r.id) +
    '</h2><div class="item"><div class="row"><b>' +
    money(paid(r)) +
    " MAD</b><small>of " +
    money(r.fee) +
    '</small></div><progress aria-label="Fees covered" max="' +
    r.fee +
    '" value="' +
    paid(r) +
    '"></progress><small>' +
    money(due(r)) +
    ' MAD outstanding</small></div><h3 class="mt">Demo ledger</h3><div class="row mb"><small>Opening credit</small><b>' +
    money(r.initial) +
    "</b></div>" +
    r.log
      .map(
        (l) =>
          '<div class="row mb"><small>' +
          esc(l.date) +
          "</small><b>+ " +
          money(l.amount) +
          "</b></div>",
      )
      .join("") +
    (!archived() && due(r)
      ? '<form id="payment"><label>Simulate a credit · MAD<input id="amount" type="number" required min="1" max="' +
        due(r) +
        '" placeholder="Amount"></label><button class="primary full">Record simulation</button></form>'
      : "") +
    '<small>No money moves. Simulations use the selected date.</small><div class="actions mt">' +
    (r.log.length && !archived()
      ? '<button id="reverse">Undo credit</button>'
      : "") +
    '<button id="toggle">' +
    (archived() ? "Reactivate" : "Archive") +
    "</button></div>";
  if ($("payment"))
    $("payment").onsubmit = (e) => {
      e.preventDefault();
      const amount = Number($("amount").value);
      if (!Number.isInteger(amount) || amount <= 0 || amount > due(r))
        return toast("Check the amount");
      r.log.push({ date: day(), amount });
      save();
      render();
      toast("Simulation recorded");
    };
  if ($("reverse"))
    $("reverse").onclick = () => {
      r.log.pop();
      save();
      render();
      toast("Latest simulated credit removed");
    };
  $("toggle").onclick = () => {
    r.archived = !r.archived;
    bulk = null;
    save();
    render();
    toast(r.archived ? "Moved to Archived" : "Moved to Active");
  };
}
$("list").onclick = (e) => {
  const button = e.target.closest("[data-student]");
  if (button) {
    selected = button.dataset.student;
    render();
    if (innerWidth < 790) $("detail").scrollIntoView();
  }
};
$("list").onchange = (e) => {
  const r = filtered().find((x) => x.id === e.target.dataset.mark);
  if (!r || r.archived || !marks.includes(e.target.value)) return;
  r.attendance[day()] = e.target.value;
  bulk = null;
  save();
  render();
};
$("all").onclick = () => {
  if (archived()) return;
  bulk = filtered().filter((r) => mark(r) === marks[0]);
  bulk.forEach((r) => (r.attendance[day()] = marks[1]));
  save();
  render();
  toast("Marked " + bulk.length + " present");
};
$("undo").onclick = () => {
  bulk.forEach((r) => (r.attendance[day()] = marks[0]));
  bulk = null;
  save();
  render();
};
for (let id of ["date", "archive", "cohort"])
  $(id).onchange = () => {
    if (!$("date").value) $("date").value = start;
    bulk = null;
    render();
  };
$("new").onclick = () => {
  $("add").hidden = !$("add").hidden;
};
$("add").onsubmit = (e) => {
  e.preventDefault();
  let r = make(records.length, $("program").value, Number($("fee").value));
  records.push(r);
  selected = r.id;
  $("archive").value = "active";
  $("cohort").value = r.program;
  $("add").hidden = true;
  bulk = null;
  save();
  render();
  toast("Enrolled " + r.id);
};
$("csv").onclick = () => {
  const lines = filtered().map((r) =>
    [
      day(),
      r.id,
      r.program,
      archived() ? "archived" : "active",
      mark(r),
      r.fee,
      paid(r),
      due(r),
    ].join(","),
  );
  download(
    "register-" + day() + ".csv",
    [
      "date,id,program,status,attendance,fee_mad,credited_mad,due_mad",
      ...lines,
    ].join("\r\n"),
    "text/csv;charset=utf-8",
  );
};
$("reset").onclick = () => {
  if (confirm("Reset the local demo, including attendance and credits?")) {
    records = seed();
    selected = records[0].id;
    $("cohort").value = "";
    $("archive").value = "active";
    $("date").value = start;
    $("add").hidden = true;
    bulk = null;
    save();
    render();
  }
};
render();
