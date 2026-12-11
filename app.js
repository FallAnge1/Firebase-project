import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  serverTimestamp,
  query,
  orderBy,
  where,
  Timestamp
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";

// 1) Firebase конфиг (өз жобаңыздан алыңыз:
//    Project settings → General → Your apps → web-lab → SDK setup and configuration → Config)
const firebaseConfig = {
  apiKey: "AIzaSyDBhZk0u36vsyYic_oCWDSJ1_V0GYRxb7U",
  authDomain: "edu-firebase-lab-3891b.firebaseapp.com",
  projectId: "edu-firebase-lab-3891b",
  storageBucket: "edu-firebase-lab-3891b.firebasestorage.app",
  messagingSenderId: "1015779009757",
  appId: "1:1015779009757:web:93d1ed5de945086b93e734"
};

if (firebaseConfig.apiKey === "YOUR_API_KEY") {
  document.getElementById("configWarning").style.display = "block";
}

// 2) Инициализация
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Коллекциялар
const studentsCol = collection(db, "students");
const tasksCol = collection(db, "tasks");
const feedbackCol = collection(db, "feedback");
const homeworksCol = collection(db, "homeworks");

// ---------- Көмекші функциялар ----------
const $ = (id) => document.getElementById(id);

// Firestore Timestamp → оқылатын мәтін
function formatDate(ts) {
  return ts ? ts.toDate().toLocaleString("ru-RU") : "—";
}

// Тізімге жол қосу (textContent — қауіпсіз, HTML инъекция болмайды)
function addListItem(listEl, mainText, smallText) {
  const li = document.createElement("li");
  li.textContent = mainText;
  if (smallText) {
    li.appendChild(document.createElement("br"));
    const small = document.createElement("small");
    small.textContent = smallText;
    li.appendChild(small);
  }
  listEl.appendChild(li);
  return li;
}

function showEmpty(listEl) {
  addListItem(listEl, "Дерек жоқ");
}

function readScore(inputEl) {
  const raw = inputEl.value.trim();
  return raw === "" ? NaN : Number(raw);
}

// ---------- Табтар ----------
document.querySelectorAll("nav button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("nav button").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll("main section").forEach((s) => s.classList.remove("active"));
    btn.classList.add("active");
    $(btn.dataset.tab).classList.add("active");
  });
});

// =====================================================
//  СТУДЕНТТЕР (негізгі жұмыс + Тапсырма 1 + Тапсырма B)
// =====================================================
const studentName = $("studentName");
const studentGroup = $("studentGroup");
const studentScore = $("studentScore");
const list = $("list");

// 4) WRITE: addDoc арқылы жаңа құжат қосу
$("btnAdd").addEventListener("click", async () => {
  const name = studentName.value.trim();
  const group = studentGroup.value.trim();
  const score = readScore(studentScore);

  // Валидация
  if (!name || !group || Number.isNaN(score)) {
    alert("Барлық өрісті дұрыс толтырыңыз!");
    return;
  }
  if (score < 0 || score > 100) {
    alert("Балл 0-100 аралығында болсын!");
    return;
  }

  try {
    await addDoc(studentsCol, {
      name,
      group,
      class: group, // Тапсырма 1: "class" өрісі (сынып)
      score,
      createdAt: serverTimestamp()
    });
    alert("Дерек сәтті қосылды!");
    studentName.value = "";
    studentGroup.value = "";
    studentScore.value = "";
  } catch (err) {
    console.error(err);
    alert("Қате: дерек қосылмады!");
  }
});

function renderStudents(docs) {
  list.innerHTML = "";
  docs.forEach((doc) => {
    const d = doc.data();
    addListItem(list, `${d.name} | ${d.group} | ${d.score} балл`, formatDate(d.createdAt));
  });
  if (docs.length === 0) showEmpty(list);
}

// 5) READ: getDocs арқылы оқу + сұрыптау (соңғысы жоғарыда)
$("btnLoad").addEventListener("click", async () => {
  try {
    const q = query(studentsCol, orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    renderStudents(snapshot.docs);
  } catch (err) {
    console.error(err);
    alert("Қате: деректер оқылмады!");
  }
});

// Тапсырма B: тек өз тобыңыздың студенттерін көрсету (where арқылы filter)
$("btnFilter").addEventListener("click", async () => {
  const group = $("filterGroup").value.trim();
  if (!group) {
    $("btnLoad").click();
    return;
  }
  try {
    // where + orderBy әр түрлі өрісте болса, Firestore индекс сұрайды,
    // сондықтан сұрыптауды JavaScript-та жасаймыз
    const q = query(studentsCol, where("group", "==", group));
    const snapshot = await getDocs(q);
    const docs = snapshot.docs.sort(
      (a, b) => (b.data().createdAt?.toMillis() ?? 0) - (a.data().createdAt?.toMillis() ?? 0)
    );
    renderStudents(docs);
  } catch (err) {
    console.error(err);
    alert("Қате: деректер оқылмады!");
  }
});

// =====================================================
//  ТАПСЫРМА A: tasks коллекциясы
// =====================================================
$("btnAddTask").addEventListener("click", async () => {
  const title = $("taskTitle").value.trim();
  const deadline = $("taskDeadline").value.trim();
  const isDone = $("taskIsDone").checked;

  if (!title || !deadline) {
    alert("Барлық өрісті толтырыңыз!");
    return;
  }

  try {
    await addDoc(tasksCol, {
      title,
      deadline, // мәтін түрінде
      isDone,   // boolean
      createdAt: serverTimestamp()
    });
    alert("Тапсырма қосылды!");
    $("taskTitle").value = "";
    $("taskDeadline").value = "";
    $("taskIsDone").checked = false;
  } catch (err) {
    console.error(err);
    alert("Қате: тапсырма қосылмады!");
  }
});

$("btnLoadTasks").addEventListener("click", async () => {
  const taskList = $("taskList");
  taskList.innerHTML = "";
  try {
    const q = query(tasksCol, orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    snapshot.forEach((doc) => {
      const d = doc.data();
      const mark = d.isDone ? " ✅" : " ⏳";
      addListItem(taskList, `${d.title} | deadline: ${d.deadline}${mark}`, formatDate(d.createdAt));
    });
    if (snapshot.size === 0) showEmpty(taskList);
  } catch (err) {
    console.error(err);
    alert("Қате: тапсырмалар оқылмады!");
  }
});

// =====================================================
//  ТАПСЫРМА 2: Формативті бағалау және кері байланыс
// =====================================================
$("btnAddFeedback").addEventListener("click", async () => {
  const studentName = $("fbStudent").value.trim();
  const taskName = $("fbTask").value.trim();
  const score = readScore($("fbScore"));
  const comment = $("fbComment").value.trim();

  if (!studentName || !taskName || !comment || Number.isNaN(score)) {
    alert("Барлық өрісті толтырыңыз!");
    return;
  }
  if (score < 0 || score > 100) {
    alert("Баға 0-100 аралығында болсын!");
    return;
  }

  try {
    await addDoc(feedbackCol, {
      studentName,
      taskName,
      score,
      comment,
      createdAt: serverTimestamp()
    });
    alert("Пікір қосылды!");
    ["fbStudent", "fbTask", "fbScore", "fbComment"].forEach((id) => ($(id).value = ""));
  } catch (err) {
    console.error(err);
    alert("Қате: пікір қосылмады!");
  }
});

$("btnLoadFeedback").addEventListener("click", async () => {
  const feedbackList = $("feedbackList");
  feedbackList.innerHTML = "";
  try {
    const q = query(feedbackCol, orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    snapshot.forEach((doc) => {
      const d = doc.data();
      addListItem(
        feedbackList,
        `${d.studentName} | ${d.taskName} | ${d.score} балл — «${d.comment}»`,
        `Уақыты: ${formatDate(d.createdAt)}`
      );
    });
    if (snapshot.size === 0) showEmpty(feedbackList);
  } catch (err) {
    console.error(err);
    alert("Қате: пікірлер оқылмады!");
  }
});

// =====================================================
//  ТАПСЫРМА 3: Үй тапсырмасын бақылау (deadline + timestamp)
// =====================================================
$("btnAddHomework").addEventListener("click", async () => {
  const student = $("hwStudent").value.trim();
  const task = $("hwTask").value.trim();
  const deadlineValue = $("hwDeadline").value;

  if (!student || !task || !deadlineValue) {
    alert("Барлық өрісті толтырыңыз (deadline қоса)!");
    return;
  }

  const deadline = new Date(deadlineValue);
  // Логика: submittedAt > deadline → isLate = true
  const isLate = new Date() > deadline;

  try {
    await addDoc(homeworksCol, {
      student,
      task,
      deadline: Timestamp.fromDate(deadline),
      submittedAt: serverTimestamp(),
      isLate
    });
    alert(isLate ? "Тапсырылды (кеш!)" : "Тапсырылды (уақытында)");
    $("hwStudent").value = "";
    $("hwTask").value = "";
  } catch (err) {
    console.error(err);
    alert("Қате: үй тапсырмасы қосылмады!");
  }
});

$("btnLoadHomeworks").addEventListener("click", async () => {
  const homeworkList = $("homeworkList");
  const lateStats = $("lateStats");
  homeworkList.innerHTML = "";
  lateStats.innerHTML = "";

  try {
    const q = query(homeworksCol, orderBy("submittedAt", "desc"));
    const snapshot = await getDocs(q);
    const lateCount = {}; // { оқушы: кеш саны }

    snapshot.forEach((doc) => {
      const d = doc.data();
      const li = addListItem(
        homeworkList,
        `${d.task} — ${d.student}`,
        `Тапсырды: ${formatDate(d.submittedAt)} | Deadline: ${formatDate(d.deadline)}`
      );
      const badge = document.createElement("span");
      badge.className = d.isLate ? "badge late" : "badge ok";
      badge.textContent = d.isLate ? "Кеш тапсырды" : "Уақытында";
      li.insertBefore(badge, li.childNodes[1]);

      if (d.isLate) lateCount[d.student] = (lateCount[d.student] || 0) + 1;
    });

    if (snapshot.size === 0) {
      showEmpty(homeworkList);
      return;
    }

    // Қорытынды: қай оқушы жиі кеш тапсырады?
    const rows = Object.entries(lateCount).sort((a, b) => b[1] - a[1]);
    if (rows.length === 0) {
      lateStats.textContent = "Барлық оқушы уақытында тапсырған 👍";
    } else {
      lateStats.appendChild(buildTable(["Оқушы", "Кеш тапсыру саны"], rows));
    }
  } catch (err) {
    console.error(err);
    alert("Қате: үй тапсырмалары оқылмады!");
  }
});

// =====================================================
//  ТАПСЫРМА 4: Learning Analytics
// =====================================================
function buildTable(headers, rows) {
  const table = document.createElement("table");
  const headRow = table.insertRow();
  headers.forEach((h) => {
    const th = document.createElement("th");
    th.textContent = h;
    headRow.appendChild(th);
  });
  rows.forEach((row) => {
    const tr = table.insertRow();
    row.forEach((cell) => (tr.insertCell().textContent = cell));
  });
  return table;
}

function addHeading(parent, text) {
  const h = document.createElement("h4");
  h.textContent = text;
  parent.appendChild(h);
}

async function loadAllStudents() {
  const q = query(studentsCol, orderBy("createdAt", "asc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => doc.data());
}

$("btnAnalyze").addEventListener("click", async () => {
  const result = $("analyticsResult");
  result.innerHTML = "";

  let students;
  try {
    students = await loadAllStudents();
  } catch (err) {
    console.error(err);
    alert("Қате: деректер оқылмады!");
    return;
  }

  if (students.length === 0) {
    result.textContent = "Дерек жоқ. Алдымен «Студенттер» бөлімінде деректер қосыңыз.";
    return;
  }

  // 1) Топтар бойынша орташа балл
  const groups = {};
  students.forEach((s) => {
    if (!groups[s.group]) groups[s.group] = { sum: 0, count: 0 };
    groups[s.group].sum += s.score;
    groups[s.group].count++;
  });
  const groupRows = Object.entries(groups)
    .map(([g, v]) => [g, v.count, (v.sum / v.count).toFixed(1)])
    .sort((a, b) => b[2] - a[2]);

  const overallAvg = students.reduce((sum, s) => sum + s.score, 0) / students.length;
  addHeading(result, `Жалпы орташа балл: ${overallAvg.toFixed(1)} (${students.length} жазба)`);
  addHeading(result, "1) Топтар бойынша орташа балл");
  result.appendChild(buildTable(["Топ", "Жазба саны", "Орташа балл"], groupRows));
  addHeading(result, `🏆 Орташа балы ең жоғары топ: ${groupRows[0][0]} (${groupRows[0][2]})`);

  // 2) Қай уақытта (сағат) тапсырмалар жиі тапсырылады
  const hours = {};
  students.forEach((s) => {
    if (!s.createdAt) return;
    const h = s.createdAt.toDate().getHours();
    hours[h] = (hours[h] || 0) + 1;
  });
  const hourRows = Object.entries(hours)
    .sort((a, b) => b[1] - a[1])
    .map(([h, c]) => [`${String(h).padStart(2, "0")}:00 – ${String(h).padStart(2, "0")}:59`, c]);
  addHeading(result, "2) Тапсыру уақыты (сағат бойынша)");
  result.appendChild(buildTable(["Уақыт аралығы", "Тапсыру саны"], hourRows));

  // 3) Үлгерімі төмен оқушылар (< 50 балл) және үлгерімі төмендеп бара жатқандар
  const lowRows = students
    .filter((s) => s.score < 50)
    .map((s) => [s.name, s.group, s.score]);
  addHeading(result, "3) Үлгерімі төмен оқушылар (50 балдан төмен)");
  if (lowRows.length) {
    result.appendChild(buildTable(["Оқушы", "Топ", "Балл"], lowRows));
  } else {
    result.appendChild(document.createTextNode("Жоқ 👍"));
  }

  // Бір оқушының бірнеше жазбасы болса: бірінші және соңғы бағаны салыстырамыз
  const byStudent = {};
  students.forEach((s) => {
    const key = `${s.name} (${s.group})`;
    (byStudent[key] = byStudent[key] || []).push(s.score);
  });
  const fallingRows = Object.entries(byStudent)
    .filter(([, scores]) => scores.length > 1 && scores[scores.length - 1] < scores[0])
    .map(([name, scores]) => [name, scores.join(" → ")]);
  addHeading(result, "Үлгерімі төмендеп бара жатқан оқушылар");
  if (fallingRows.length) {
    result.appendChild(buildTable(["Оқушы", "Бағалар динамикасы"], fallingRows));
  } else {
    result.appendChild(document.createTextNode("Анықталмады (бір оқушыға кемінде 2 жазба керек)."));
  }
});

// Қосымша: деректерді CSV форматына экспорттау (Excel / Power BI үшін)
$("btnExportCsv").addEventListener("click", async () => {
  let students;
  try {
    students = await loadAllStudents();
  } catch (err) {
    console.error(err);
    alert("Қате: деректер оқылмады!");
    return;
  }

  const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [["name", "group", "score", "createdAt"].join(";")];
  students.forEach((s) => {
    lines.push([s.name, s.group, s.score, formatDate(s.createdAt)].map(escape).join(";"));
  });

  // "﻿" (BOM) — Excel кириллица/қазақ әріптерін дұрыс ашуы үшін
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "students.csv";
  a.click();
  URL.revokeObjectURL(a.href);
});
