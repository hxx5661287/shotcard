const KEY = "shotcard.v1";

const emptyShot = () => ({
  start: "",
  end: "",
  size: "中景",
  move: "固定",
  action: "",
  line: "",
});

const state = load() || {
  title: "",
  style: "",
  cast: "",
  shots: [emptyShot()],
};

const $ = (id) => document.getElementById(id);

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.shots)) return null;
    return data;
  } catch {
    return null;
  }
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}

function line(label, value) {
  const text = String(value || "").trim();
  return text ? `${label}${text}` : "";
}

function markdown() {
  const shots = state.shots
    .map((shot, index) => {
      const when = [shot.start, shot.end].filter(Boolean).join("–");
      const head = [`镜${index + 1}`, when, shot.size, shot.move].filter(Boolean).join(" · ");
      return [head, line("动作：", shot.action), line("对白：", shot.line)]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n\n");
  return [
    `# ${state.title.trim() || "未命名"}`,
    "",
    "## 风格",
    state.style.trim() || "（未写）",
    "",
    "## 人物、场景与道具",
    state.cast.trim() || "（未写）",
    "",
    "## 分镜",
    shots || "（还没有镜头）",
    "",
  ].join("\n");
}

function render() {
  $("title").value = state.title;
  $("style").value = state.style;
  $("cast").value = state.cast;
  $("output").textContent = markdown();
  const box = $("shots");
  box.replaceChildren();
  state.shots.forEach((shot, index) => {
    const card = document.createElement("article");
    card.className = "shot";
    card.innerHTML = `
      <div class="shot-top">
        <strong>镜 ${index + 1}</strong>
        <button type="button" class="ghost" data-remove="${index}">删除</button>
      </div>
      <div class="times">
        ${field("start", "开始", shot.start, index)}
        ${field("end", "结束", shot.end, index)}
        ${field("size", "景别", shot.size, index)}
        ${field("move", "运镜", shot.move, index)}
      </div>
      ${area("action", "动作", shot.action, index)}
      ${area("line", "对白", shot.line, index)}
    `;
    box.appendChild(card);
  });
  save();
}

function field(key, label, value, index) {
  return `<label class="field">${label}<input data-shot="${index}" data-key="${key}" value="${escapeAttr(value)}" /></label>`;
}

function area(key, label, value, index) {
  return `<label class="field">${label}<textarea data-shot="${index}" data-key="${key}" rows="2">${escapeText(value)}</textarea></label>`;
}

function escapeAttr(value) {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function escapeText(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

function toast(text) {
  const node = $("toast");
  node.textContent = text;
  node.classList.add("show");
  setTimeout(() => node.classList.remove("show"), 1600);
}

$("title").addEventListener("input", (event) => {
  state.title = event.target.value;
  $("output").textContent = markdown();
  save();
});
$("style").addEventListener("input", (event) => {
  state.style = event.target.value;
  $("output").textContent = markdown();
  save();
});
$("cast").addEventListener("input", (event) => {
  state.cast = event.target.value;
  $("output").textContent = markdown();
  save();
});

$("shots").addEventListener("input", (event) => {
  const index = Number(event.target.dataset.shot);
  const key = event.target.dataset.key;
  if (!state.shots[index] || !key) return;
  state.shots[index][key] = event.target.value;
  $("output").textContent = markdown();
  save();
});

$("shots").addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove]");
  if (!button) return;
  state.shots.splice(Number(button.dataset.remove), 1);
  if (state.shots.length === 0) state.shots.push(emptyShot());
  render();
});

$("add").addEventListener("click", () => {
  state.shots.push(emptyShot());
  render();
});

$("example").addEventListener("click", () => {
  state.title = "雨停后的巷口";
  state.style = "手持纪实，节奏偏慢。湿冷的青灰色，路灯是唯一的暖色。";
  state.cast = "年轻女人，深色外套，肩上有湿痕。窄巷，地面反光，墙边一辆旧自行车。";
  state.shots = [
    { start: "0s", end: "3s", size: "全景", move: "固定", action: "她站在巷口，看着地面上的水洼。", line: "" },
    { start: "3s", end: "7s", size: "近景", move: "缓推", action: "她把滑落的头发别到耳后，抬头看巷子尽头。", line: "雨停了。" },
  ];
  render();
});

$("clear").addEventListener("click", () => {
  state.title = "";
  state.style = "";
  state.cast = "";
  state.shots = [emptyShot()];
  render();
});

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(markdown());
    toast("已复制");
  } catch {
    toast("复制失败，请从右侧文稿手动选择");
  }
});

$("download").addEventListener("click", () => {
  const blob = new Blob([markdown()], { type: "text/markdown;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${state.title.trim() || "shotcard"}.md`;
  link.click();
  URL.revokeObjectURL(link.href);
});

render();
