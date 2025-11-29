let appliances = [];
let currentUser = null;

const applianceStandards = {
  "AC": { idealWatt: 1300 },
  "Fan": { idealWatt: 70 },
  "Fridge": { idealWatt: 180 },
  "Geyser": { idealWatt: 1500 },
  "Washing Machine": { idealWatt: 500 },
  "Heater": { idealWatt: 1000 }
};

function calculateTNEBBill(units) {
  let bill = 0;
  if (units <= 100) {
    bill = 0;
  } else if (units <= 200) {
    bill = (units - 100) * 2.35;
  } else if (units <= 500) {
    bill = (100 * 2.25) + (units - 200) * 4.5;
  } else {
    bill = (100 * 2.25) + (300 * 4.5) + (units - 500) * 6;
  }
  return parseFloat(bill.toFixed(2));
}

function addAppliance() {
  const name = document.getElementById("appliance").value.trim();
  const wattage = parseFloat(document.getElementById("wattage").value);
  const hours = parseFloat(document.getElementById("hours").value);

  if (!name || isNaN(wattage) || isNaN(hours) || wattage <= 0 || hours <= 0) {
    alert("❌ Invalid input. Fill all fields correctly.");
    return;
  }

  const matchedKey = Object.keys(applianceStandards).find(key => key.toLowerCase() === name.toLowerCase());
  if (matchedKey) {
    const ideal = applianceStandards[matchedKey].idealWatt;
    if (wattage > ideal * 1.3) {
      alert(`⚠️ ${matchedKey} uses ${wattage}W. Recommended: ≤ ${ideal}W.`);
    }
  }

  const usage = (wattage * hours * 30) / 1000;
  appliances.push({ name, wattage, hours, usage });

  document.getElementById("appliance").value = "";
  document.getElementById("wattage").value = "";
  document.getElementById("hours").value = "";
  saveAppliancesToLocal();
  updateApplianceList();
  updateResults();
}

function deleteAppliance(index) {
  appliances.splice(index, 1);
  updateApplianceList();
  updateResults();
}

function clearList() {
  appliances = [];
  updateApplianceList();
  updateResults();
}

function updateApplianceList() {
  const list = document.getElementById("applianceList");
  list.innerHTML = "";
  appliances.forEach((app, i) => {
    const li = document.createElement("li");
    li.innerHTML = `${app.name} - ${app.wattage}W × ${app.hours} hrs/day <button onclick="deleteAppliance(${i})">🗑️</button>`;
    list.appendChild(li);
  });
}

function updateResults() {
  const totalKWh = appliances.reduce((sum, a) => sum + a.usage, 0);
  const billAmount = calculateTNEBBill(totalKWh);

  // Fixed this line: removed translation and fixed variable name
  document.getElementById("totalEnergy").textContent = `🔌 Total Energy: ${totalKWh.toFixed(2)} kWh/month`;

  document.getElementById("totalBill").textContent = `💰 Estimated Bill: ₹${billAmount.toFixed(2)}`;
  document.getElementById("totalKWhReport").textContent = totalKWh.toFixed(2);

  updateTips(totalKWh);
  saveBillHistory(billAmount, "monthly");
}

function saveBillHistory(billAmount, type = "monthly") {
  if (!currentUser) return;
  const key = `bill_history_${currentUser}`;
  const history = JSON.parse(localStorage.getItem(key) || "[]");

  const now = new Date();
  const entry = {
    type,
    bill: billAmount,
    timestamp: now.toISOString()
  };

  history.push(entry);
  localStorage.setItem(key, JSON.stringify(history));
}

function updateTips(kWh) {
  const tip = document.getElementById("tip");
  tip.textContent = kWh < 50
    ? "💡 Great job! Your usage is minimal."
    : kWh < 150
      ? "💡 Consider reducing heavy appliances like geysers or ACs."
      : "💡 High usage! Try LED bulbs or energy-efficient devices.";
}

function updateEstimates() {
  const mode = document.getElementById("estimateMode").value;
  const totalKWhMonthly = appliances.reduce((sum, app) => sum + app.usage, 0);
  let totalKWh = mode === "yearly" ? totalKWhMonthly * 12 : totalKWhMonthly;
  const bill = calculateTNEBBill(totalKWh);

  document.getElementById("totalEnergy").textContent = `🔌 Total Energy: ${totalKWh.toFixed(2)} kWh/${mode}`;
  document.getElementById("estimatedBill").textContent = `💰 Estimated Bill: ₹${bill.toFixed(2)}`;

  updateTips(totalKWh);
  saveBillHistory(bill, mode);
}
function saveAppliances() {
  if (!currentUser) return alert("⚠️ Login required.");
  const lastMonthKey = `last_month_appliances_${currentUser}`;
  const currentKey = `saved_appliances_${currentUser}`;
  const currentData = JSON.parse(localStorage.getItem(currentKey) || "[]");

  localStorage.setItem(lastMonthKey, JSON.stringify(currentData));
  localStorage.setItem(currentKey, JSON.stringify(appliances));
  alert(`✅ Appliances saved for ${currentUser}`);
  loadSavedAppliances();
}
function saveAppliancesToLocal() {
  localStorage.setItem('applianceList', JSON.stringify(appliances));
}

function saveMonthlySnapshot() {
  if (!currentUser) return;

  const totalKWh = appliances.reduce((sum, a) => sum + a.usage, 0);
  const bill = calculateTNEBBill(totalKWh);
  const dateKey = new Date().toISOString().slice(0, 7); // e.g., "2025-08"

  const historyKey = `user_history_${currentUser}`;
  const history = JSON.parse(localStorage.getItem(historyKey) || "{}");

  history[dateKey] = {
    appliances,
    totalKWh: parseFloat(totalKWh.toFixed(2)),
    bill: parseFloat(bill.toFixed(2))
  };

  localStorage.setItem(historyKey, JSON.stringify(history));
  alert("📊 Monthly usage snapshot saved.");
}
function showMonthlyHistory() {
  if (!currentUser) return;

  const history = JSON.parse(localStorage.getItem(`user_history_${currentUser}`) || "{}");
  const historyEl = document.getElementById("monthlyHistory");

  historyEl.innerHTML = "<h3>📅 Monthly Bill History</h3>";
  const entries = Object.entries(history).sort((a, b) => b[0].localeCompare(a[0]));

  if (entries.length === 0) {
    historyEl.innerHTML += "<p>ℹ️ No history saved yet.</p>";
    return;
  }

  entries.forEach(([month, data]) => {
    const div = document.createElement("div");
    div.className = "history-entry";
    div.innerHTML = `
      <strong>${month}</strong> — 🔌 ${data.totalKWh} kWh, 💰 ₹${data.bill}
      <details>
        <summary>🔍 View Appliances</summary>
        <ul>
          ${data.appliances.map(a => `<li>${a.name}: ${a.wattage}W × ${a.hours} hrs/day</li>`).join("")}
        </ul>
      </details>
    `;
    historyEl.appendChild(div);
  });
}

function loadSavedAppliances() {
  if (!currentUser) return;
  const savedData = localStorage.getItem(`saved_appliances_${currentUser}`);
  const savedList = savedData ? JSON.parse(savedData) : [];

  const savedListEl = document.getElementById("savedApplianceList");
  savedListEl.innerHTML = "";

  savedList.forEach((app, index) => {
    const li = document.createElement("li");
    li.innerHTML = `${app.name} - ${app.wattage}W × ${app.hours} hrs/day <button onclick="deleteSavedAppliance(${index})">❌</button>`;
    savedListEl.appendChild(li);
  });
}

function deleteSavedAppliance(index) {
  const key = `saved_appliances_${currentUser}`;
  const savedData = JSON.parse(localStorage.getItem(key) || "[]");
  savedData.splice(index, 1);
  localStorage.setItem(key, JSON.stringify(savedData));
  loadSavedAppliances();
}

function loadUserData() {
  const data = localStorage.getItem(`appliances_${currentUser}`);
  appliances = data ? JSON.parse(data) : [];
  updateApplianceList();
  updateResults();
}

function registerUser() {
  const username = document.getElementById("authUsername").value.trim();
  const password = document.getElementById("authPassword").value;
  const users = JSON.parse(localStorage.getItem("users") || "{}");

  if (!username || !password) return alert("❌ Fill both fields.");
  if (users[username]) return alert("⚠️ Username exists. Try login.");

  users[username] = { password };
  localStorage.setItem("users", JSON.stringify(users));
  alert("✅ Registration successful!");
}

function loginUser() {
  const username = document.getElementById("authUsername").value.trim();
  const password = document.getElementById("authPassword").value;
  const users = JSON.parse(localStorage.getItem("users") || "{}");

  if (!users[username]) return alert("❌ User not found.");
  if (users[username].password !== password) return alert("🔒 Incorrect password.");

  currentUser = username;
  localStorage.setItem("loggedInUser", username);
  loadUserData();
  loadSavedAppliances();
  showUserUI();
  alert(`✅ Logged in as ${username}`);
}

// At the top of script.js — keep your current code above this point

function downloadCurrentAppliancePDF() {
  if (!currentUser || appliances.length === 0) {
    alert("⚠️ Please log in and add appliances.");
    return;
  }

  const totalKWh = appliances.reduce((sum, a) => sum + a.usage, 0);
  const bill = calculateTNEBBill(totalKWh);
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ margin: 20 });

  const leftMargin = 20;
  let y = 20;

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("Smart Energy Consumption Report", leftMargin, y);
  y += 10;

  // Subheading
  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.text(`Generated for: ${currentUser}`, leftMargin, y);
  y += 10;

  // Summary
  doc.setFontSize(11);
  doc.text(`Total Appliances: ${appliances.length}`, leftMargin, y); y += 7;
  doc.text(`Total Monthly Energy Consumption: ${totalKWh.toFixed(2)} kWh`, leftMargin, y); y += 7;
  doc.text(`Estimated Electricity Bill: Rs:${bill.toFixed(2)}`, leftMargin, y); y += 10;

  doc.setFont("helvetica", "bold");
  doc.text("Appliance Details:", leftMargin, y); y += 8;
  doc.setFont("helvetica", "normal");

  // Appliance table
  appliances.forEach((a, i) => {
    doc.setFontSize(10);
    doc.text(`${i + 1}. ${a.name} - ${a.wattage} W × ${a.hours} hrs/day`, leftMargin + 2, y);
    y += 7;

    if (y > 275) {
      doc.addPage();
      y = 20;
    }
  });

  doc.save(`SmartEnergy_Current_Report_${currentUser}.pdf`);
}

function downloadSavedAppliancePDF() {
  if (!currentUser) return alert("⚠️ Please log in.");
  const saved = JSON.parse(localStorage.getItem(`saved_appliances_${currentUser}`) || "[]");
  if (saved.length === 0) return alert("⚠️ No saved appliance data found.");

  const totalKWh = saved.reduce((sum, a) => sum + a.usage, 0);
  const bill = calculateTNEBBill(totalKWh);

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ margin: 20 });

  const leftMargin = 20;
  let y = 20;

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("Saved Appliance Energy Report", leftMargin, y);
  y += 10;

  // Subheading
  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.text(`Generated for: ${currentUser}`, leftMargin, y);
  y += 10;

  // Summary
  doc.setFontSize(11);
  doc.text(`Total Appliances: ${saved.length}`, leftMargin, y); y += 7;
  doc.text(`Total Monthly Energy Consumption: ${totalKWh.toFixed(2)} kWh`, leftMargin, y); y += 7;
  doc.text(`Estimated Electricity Bill: Rs:${bill.toFixed(2)}`, leftMargin, y); y += 10;

  doc.setFont("helvetica", "bold");
  doc.text("Appliance Details:", leftMargin, y); y += 8;
  doc.setFont("helvetica", "normal");

  // Appliance list
  saved.forEach((a, i) => {
    doc.setFontSize(10);
    doc.text(`${i + 1}. ${a.name} - ${a.wattage} W × ${a.hours} hrs/day`, leftMargin + 2, y);
    y += 7;

    if (y > 275) {
      doc.addPage();
      y = 20;
    }
  });

  doc.save(`SmartEnergy_Saved_Report_${currentUser}.pdf`);
}


function logout() {
  currentUser = null;
  localStorage.removeItem("loggedInUser");
  appliances = [];
  updateApplianceList();
  updateResults();
  document.getElementById("authSection").style.display = "block";
  document.getElementById("userGreeting").style.display = "none";
  document.getElementById("savedApplianceList").innerHTML = "";
}

function showUserUI() {
  document.getElementById("authSection").style.display = "none";
  document.getElementById("userGreeting").style.display = "block";
  document.getElementById("loggedInUser").textContent = currentUser;
}

window.onload = () => {
  const loggedUser = localStorage.getItem("loggedInUser");
  if (loggedUser) {
    currentUser = loggedUser;
    loadUserData();
    loadSavedAppliances();
    showUserUI();
  } else {
    document.getElementById("authSection").style.display = "block";
  }
};

function toggleMode() {
  document.body.classList.toggle("dark-mode");
  localStorage.setItem("theme", document.body.classList.contains("dark-mode") ? "dark" : "light");
}

window.addEventListener("load", () => {
  const theme = localStorage.getItem("theme");
  if (theme === "dark") document.body.classList.add("dark-mode");
});

function showResetForm() {
  document.getElementById("resetForm").style.display = "block";
}

function resetPassword() {
  const username = document.getElementById("resetUsername").value.trim();
  const newPass = document.getElementById("newPassword").value;
  const users = JSON.parse(localStorage.getItem("users") || "{}");

  if (!users[username]) return alert("❌ Username not found.");
  users[username].password = newPass;
  localStorage.setItem("users", JSON.stringify(users));
  alert("✅ Password reset successful!");
  document.getElementById("resetForm").style.display = "none";
}

function compareApplianceData() {
  const lastData = JSON.parse(localStorage.getItem(`last_month_appliances_${currentUser}`) || "[]");
  const lastKWh = lastData.reduce((sum, a) => sum + a.usage, 0);
  const currentKWh = appliances.reduce((sum, a) => sum + a.usage, 0);
  const diff = currentKWh - lastKWh;
  const percent = ((diff / (lastKWh || 1)) * 100).toFixed(2);

  document.getElementById("comparisonResult").innerHTML = `
    <p>📆 Last Month: ${lastKWh.toFixed(2)} kWh</p>
    <p>📆 This Month: ${currentKWh.toFixed(2)} kWh</p>
    <p>📈 Change: ${diff >= 0 ? "+" : ""}${diff.toFixed(2)} kWh (${percent}%)</p>
  `;
}

function handleApplianceTypeChange() {
  const dropdown = document.getElementById("applianceType");
  const input = document.getElementById("appliance");

  if (dropdown.value === "custom") {
    input.value = "";
    input.disabled = false;
  } else {
    const applianceName = dropdown.options[dropdown.selectedIndex].text;
    input.value = applianceName;
    input.disabled = true;
  }
}
