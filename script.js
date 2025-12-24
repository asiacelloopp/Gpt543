// =====================================
// متغيرات عامة
// =====================================
let employees = [];
let currentUser = null;
let currentRole = null;
let isClockedIn = false;
const SESSION_KEY = "attendance_session_v1";

// =====================================
// عناصر HTML
// =====================================
const loginPage = document.getElementById("loginPage");
const employeeDashboard = document.getElementById("employeeDashboard");
const adminDashboard = document.getElementById("adminDashboard");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const roleSelect = document.getElementById("role");
const toastBox = document.getElementById("toast");
const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const employeeTable = document.getElementById("employeeTable");
const newEmployeeName = document.getElementById("newEmployeeName");
const newEmployeeUsername = document.getElementById("newEmployeeUsername");
const newEmployeePassword = document.getElementById("newEmployeePassword");
const newEmployeeImage = document.getElementById("newEmployeeImage");
const reportContent = document.getElementById("reportContent");

// =====================================
// تحميل البيانات والجلسة
// =====================================
window.onload = () => {
  employees = JSON.parse(localStorage.getItem("employees") || "[]");

  const session = JSON.parse(localStorage.getItem(SESSION_KEY));

  // اخفاء كل الصفحات بالبداية
  loginPage.style.display = "flex";
  employeeDashboard.style.display = "none";
  adminDashboard.style.display = "none";

  if (session && session.role && session.username) {
    if (session.role === "admin") {
      currentRole = "admin";
      showAdmin();
    } else if (session.role === "employee") {
      const user = employees.find(e => e.username === session.username);
      if (user) {
        currentUser = user;
        currentRole = "employee";
        showEmployee();
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    }
  }

  renderEmployeeTable();
};

// =====================================
// تسجيل الدخول
// =====================================
function login() {
  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();
  const role = roleSelect.value;

  if (!username || !password) return toast("أدخل اسم المستخدم وكلمة المرور", "error");

  if (role === "employee") {
    const user = employees.find(e => e.username === username && e.password === password);
    if (!user) return toast("بيانات الموظف غير صحيحة", "error");

    currentUser = user;
    currentRole = "employee";

  } else if (role === "admin") {
    // المدير يمكنه تسجيل الدخول مباشرة بدون تحقق
    currentRole = "admin";
  } else {
    return toast("اختر الدور", "error");
  }

  // حفظ الجلسة
  localStorage.setItem(SESSION_KEY, JSON.stringify({ role, username }));

  // عرض الصفحة المناسبة
  if (currentRole === "admin") showAdmin();
  if (currentRole === "employee") showEmployee();

  renderEmployeeTable();
}

// =====================================
// عرض الصفحات
// =====================================
function showEmployee() {
  loginPage.style.display = "none";
  employeeDashboard.style.display = "flex";
  adminDashboard.style.display = "none";
  startCamera();
}

function showAdmin() {
  loginPage.style.display = "none";
  adminDashboard.style.display = "flex";
  employeeDashboard.style.display = "none";
}

// =====================================
// تسجيل الخروج
// =====================================
function logout() {
  localStorage.removeItem(SESSION_KEY);
  currentUser = null;
  currentRole = null;
  isClockedIn = false;

  loginPage.style.display = "flex";
  employeeDashboard.style.display = "none";
  adminDashboard.style.display = "none";
  toast("تم تسجيل الخروج بنجاح", "success");
}

// =====================================
// الكاميرا
// =====================================
function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  navigator.mediaDevices.getUserMedia({ video: true })
    .then(stream => video.srcObject = stream)
    .catch(() => toast("فشل فتح الكاميرا", "error"));
}

// =====================================
// التقاط صورة + AI محاكاة
// =====================================
async function takePhoto() {
  if (!currentUser) return toast("لم يتم تسجيل الدخول", "error");

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);

  currentUser.imageData = canvas.toDataURL("image/png");
  save();

  // AI محاكاة
  const ok = await verifyFace(currentUser.imageData);
  if (ok) toast("تم التحقق من الوجه بنجاح ✅", "success");
}

// =====================================
// AI محاكاة
// =====================================
async function verifyFace(image) {
  try {
    // محاكاة معالجة AI
    await new Promise(res => setTimeout(res, 1000));
    return true;
  } catch {
    toast("خطأ في التحقق من الوجه", "error");
    return false;
  }
}

// =====================================
// حضور وخروج
// =====================================
function clockIn() {
  if (!currentUser) return toast("لم يتم تسجيل الدخول", "error");
  if (isClockedIn) return toast("أنت مسجل حضور مسبقاً", "error");

  isClockedIn = true;
  currentUser.present++;
  save();
  toast("✅ تم تسجيل الحضور", "success");
}

function clockOut() {
  if (!currentUser) return toast("لم يتم تسجيل الدخول", "error");
  if (!isClockedIn) return toast("لم تسجل حضور", "error");

  isClockedIn = false;
  save();
  toast("👋 تم تسجيل الخروج", "success");
}

// =====================================
// إضافة موظف
// =====================================
function addEmployee() {
  const name = newEmployeeName.value.trim();
  const username = newEmployeeUsername.value.trim();
  const password = newEmployeePassword.value.trim();
  const img = newEmployeeImage.files[0];

  if (!name || !username || !password || !img) return toast("أكمل جميع الحقول", "error");
  if (employees.some(e => e.username === username)) return toast("اسم المستخدم موجود", "error");

  const reader = new FileReader();
  reader.onload = e => {
    employees.push({
      name,
      username,
      password,
      imageData: e.target.result,
      present: 0,
      absent: 0,
      lastLocation: null
    });
    save();
    toast("تم إضافة الموظف", "success");

    newEmployeeName.value = "";
    newEmployeeUsername.value = "";
    newEmployeePassword.value = "";
    newEmployeeImage.value = "";
  };
  reader.readAsDataURL(img);
}

// =====================================
// جدول المدير
// =====================================
function renderEmployeeTable() {
  if (!employeeTable) return;
  employeeTable.innerHTML = "";

  employees.forEach(emp => {
    const loc = emp.lastLocation ? `${emp.lastLocation.lat}, ${emp.lastLocation.lng}` : "-";
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${emp.name}</td>
      <td>${emp.username}</td>
      <td>${emp.present}</td>
      <td>${emp.absent}</td>
      <td>${loc}</td>
      <td><button class="btn-primary" onclick="viewEmployee('${emp.username}')">عرض</button></td>
    `;
    employeeTable.appendChild(tr);
  });
}

// =====================================
// عرض بيانات موظف
// =====================================
function viewEmployee(username) {
  const emp = employees.find(e => e.username === username);
  if (!emp) return;

  let info = `اسم الموظف: ${emp.name}\nالحضور: ${emp.present}\nالغياب: ${emp.absent}\nآخر موقع: ${emp.lastLocation ? emp.lastLocation.lat + ", " + emp.lastLocation.lng : "-"}`;

  if (emp.imageData) {
    const win = window.open("");
    win.document.write(`<h3>${info}</h3><img src="${emp.imageData}" style="max-width:300px;">`);
  } else {
    alert(info);
  }
}

// =====================================
// حفظ البيانات
// =====================================
function save() {
  localStorage.setItem("employees", JSON.stringify(employees));
  renderEmployeeTable();
}

// =====================================
// Toast
// =====================================
function toast(msg, type = "success") {
  toastBox.textContent = msg;
  toastBox.className = `toast ${type} show`;
  setTimeout(() => toastBox.className = "toast", 3000);
}