const quickMoodTexts = {
  "Senang": "Hari ini aku merasa cukup senang, punya energi positif, dan ingin menjaga mood baik ini.",
  "Biasa aja": "Hari ini aku merasa biasa saja, tidak terlalu buruk tapi juga belum terlalu semangat.",
  "Capek": "Hari ini aku merasa capek, kurang fokus, dan badan rasanya berat.",
  "Cemas": "Hari ini aku merasa cemas, banyak pikiran, dan sulit merasa tenang.",
  "Kesal": "Hari ini aku merasa kesal karena beberapa hal tidak berjalan sesuai harapan.",
  "Sedih": "Hari ini aku merasa sedih, kurang bersemangat, dan butuh dukungan kecil."
};

const HISTORY_KEY = "calmlens_mood_history";
const THEME_KEY = "calmlens_theme";
const PROFILE_KEY = "dailycare_profile";
const LOG_KEY = "dailycare_activity_log";
const QUEST_KEY = "dailycare_quests";
const FASTING_KEY = "dailycare_fasting";
const GEMINI_API_KEY = "AIzaSyDD_-N9LDrvTJusQ-VgzxbHYrUqQgbXQeA";

const moodInput = document.getElementById("moodInput");
const analyzeBtn = document.getElementById("analyzeBtn");
const resetBtn = document.getElementById("resetBtn");
const copyBtn = document.getElementById("copyBtn");
const darkModeBtn = document.getElementById("darkModeBtn");
const messageBox = document.getElementById("messageBox");
const resultSection = document.getElementById("resultSection");
const historySection = document.getElementById("historySection");
const cameraPreview = document.getElementById("cameraPreview");
const capturedFoodImage = document.getElementById("capturedFoodImage");
const foodCanvas = document.getElementById("foodCanvas");
const cameraStatus = document.getElementById("cameraStatus");
const startCameraBtn = document.getElementById("startCameraBtn");
const captureFoodBtn = document.getElementById("captureFoodBtn");
const stopCameraBtn = document.getElementById("stopCameraBtn");
const analyzeFoodBtn = document.getElementById("analyzeFoodBtn");
const foodUploadInput = document.getElementById("foodUploadInput");
const weightInput = document.getElementById("weightInput");
const heightInput = document.getElementById("heightInput");
const ageInput = document.getElementById("ageInput");
const activityInput = document.getElementById("activityInput");
const bmiOutput = document.getElementById("bmiOutput");
const analyzeBmiBtn = document.getElementById("analyzeBmiBtn");
const hydrationWeightInput = document.getElementById("hydrationWeightInput");
const waterInput = document.getElementById("waterInput");
const exerciseInput = document.getElementById("exerciseInput");
const weatherInput = document.getElementById("weatherInput");
const hydrationOutput = document.getElementById("hydrationOutput");
const analyzeHydrationBtn = document.getElementById("analyzeHydrationBtn");
const goalInput = document.getElementById("goalInput");
const dietInput = document.getElementById("dietInput");
const allergyInput = document.getElementById("allergyInput");
const profileNoteInput = document.getElementById("profileNoteInput");
const saveProfileBtn = document.getElementById("saveProfileBtn");
const waterFill = document.getElementById("waterFill");
const waterPercent = document.getElementById("waterPercent");
const add250Btn = document.getElementById("add250Btn");
const add500Btn = document.getElementById("add500Btn");
const resetWaterBtn = document.getElementById("resetWaterBtn");
const fastingTargetInput = document.getElementById("fastingTargetInput");
const customFastingInput = document.getElementById("customFastingInput");
const fastingTimer = document.getElementById("fastingTimer");
const fastingProgress = document.getElementById("fastingProgress");
const startFastingBtn = document.getElementById("startFastingBtn");
const stopFastingBtn = document.getElementById("stopFastingBtn");
const analyzeFastingBtn = document.getElementById("analyzeFastingBtn");
const questChecks = document.querySelectorAll(".quest-check");
const levelText = document.getElementById("levelText");
const xpText = document.getElementById("xpText");
const badgeShelf = document.getElementById("badgeShelf");
const analyzeQuestBtn = document.getElementById("analyzeQuestBtn");
const bmiChart = document.getElementById("bmiChart");
const calorieChart = document.getElementById("calorieChart");
const activityLog = document.getElementById("activityLog");

let latestResultText = "";
let cameraStream = null;
let hydrationMl = 0;
let fastingInterval = null;

document.addEventListener("DOMContentLoaded", () => {
  applySavedTheme();
  loadProfile();
  loadQuestState();
  restoreFasting();
  updateHydrationVisual();
  renderActivityDashboard();
  renderHistory();
});

document.querySelectorAll("[data-mood]").forEach((button) => {
  button.addEventListener("click", () => {
    const mood = button.dataset.mood;
    moodInput.value = quickMoodTexts[mood] || "";
    moodInput.focus();
    showMessage("info", `Mood cepat "${mood}" sudah dimasukkan.`);
  });
});

darkModeBtn.addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  updateDarkModeButton(isDark);
});

analyzeBtn.addEventListener("click", async () => {
  const userMood = moodInput.value.trim();
  const apiKey = GEMINI_API_KEY.trim();

  if (!userMood) {
    showMessage("error", "Ceritakan dulu apa yang kamu rasakan hari ini.");
    return;
  }

  if (!apiKey) {
    showMessage("error", "Isi GEMINI_API_KEY di file script.js untuk menjalankan demo lokal.");
    return;
  }

  setLoading(true);
  showMessage("info", "CalmLens sedang membaca mood dan menyiapkan panduan harian.");

  try {
    const aiText = await analyzeMoodWithGemini(userMood, apiKey);
    const parsed = parseAIResponse(aiText);
    latestResultText = parsed.success ? formatResultForCopy(parsed.data) : aiText;

    if (parsed.success) {
      renderParsedResult(parsed.data);
      saveHistory(userMood, parsed.data);
      showMessage("success", "Analisis mood selesai. Ambil yang terasa cocok, tinggalkan yang tidak.");
    } else {
      renderRawResult(aiText);
      saveHistory(userMood, aiText);
      showMessage("info", "AI merespons, tetapi JSON tidak terbaca rapi. Hasil mentah tetap ditampilkan.");
    }

    renderHistory();
  } catch (error) {
    const friendlyMessage = getFriendlyError(error);
    showMessage("error", friendlyMessage);
  } finally {
    setLoading(false);
  }
});

resetBtn.addEventListener("click", () => {
  moodInput.value = "";
  resultSection.innerHTML = "";
  latestResultText = "";
  clearMessage();
});

copyBtn.addEventListener("click", async () => {
  if (!latestResultText) {
    showMessage("error", "Belum ada hasil analisis untuk disalin.");
    return;
  }

  try {
    await navigator.clipboard.writeText(latestResultText);
    showMessage("success", "Hasil berhasil disalin.");
  } catch (error) {
    showMessage("error", "Gagal menyalin hasil. Coba pilih teks hasil secara manual.");
  }
});

startCameraBtn.addEventListener("click", startFoodCamera);
captureFoodBtn.addEventListener("click", captureFoodPhoto);
stopCameraBtn.addEventListener("click", stopFoodCamera);
analyzeFoodBtn.addEventListener("click", analyzeFoodPhoto);
foodUploadInput.addEventListener("change", handleFoodUpload);
analyzeBmiBtn.addEventListener("click", analyzeBmi);
analyzeHydrationBtn.addEventListener("click", analyzeHydration);
saveProfileBtn.addEventListener("click", saveProfile);
add250Btn.addEventListener("click", () => addWater(250));
add500Btn.addEventListener("click", () => addWater(500));
resetWaterBtn.addEventListener("click", resetWater);
hydrationWeightInput.addEventListener("input", updateHydrationVisual);
waterInput.addEventListener("input", updateHydrationVisual);
exerciseInput.addEventListener("input", updateHydrationVisual);
weatherInput.addEventListener("change", updateHydrationVisual);
startFastingBtn.addEventListener("click", startFasting);
stopFastingBtn.addEventListener("click", stopFasting);
analyzeFastingBtn.addEventListener("click", analyzeFasting);
analyzeQuestBtn.addEventListener("click", analyzeQuests);
questChecks.forEach((check) => check.addEventListener("change", () => updateQuestState(true)));

// Untuk produksi, jangan panggil Gemini langsung dari frontend.
// Gunakan backend/proxy agar API key tidak terlihat publik.
async function analyzeMoodWithGemini(userMood, apiKey) {
  const prompt = `
Kamu adalah CalmLens AI, fitur dari NutriLens AI.
Tugasmu adalah membaca mood pengguna dan memberikan panduan kesehatan harian.

Analisis teks pengguna berikut:
"${userMood}"

Berikan jawaban dalam JSON valid tanpa markdown, tanpa backticks, dengan struktur:
{
  "moodUtama": "",
  "kategoriMood": "",
  "ringkasan": "",
  "penyebabKemungkinan": "",
  "solusiSehat": "",
  "rekomendasiMakananMinuman": "",
  "aktivitasRingan": "",
  "motivasi": "",
  "catatan": "Hasil ini bukan diagnosis medis. Jika kondisi terasa berat atau berlangsung lama, pertimbangkan berbicara dengan orang tepercaya atau tenaga profesional."
}

Gunakan bahasa Indonesia yang hangat, singkat, realistis, dan tidak menghakimi.
Jangan memberikan diagnosis medis.
Jangan menyarankan obat.
`;

  return generateGeminiContent(apiKey, [{ text: prompt }]);
}

async function analyzeFoodWithGemini(imageDataUrl, apiKey) {
  const profile = getProfile();
  const prompt = `
Kamu adalah NutriLens AI.
Analisis foto makanan pengguna secara hati-hati. Jika makanan tidak jelas, sebutkan keterbatasannya.

Profil pengguna:
- Tujuan: ${profile.goal}
- Diet: ${profile.diet}
- Alergi: ${profile.allergies || "tidak diisi"}
- Catatan: ${profile.note || "tidak ada"}

Berikan jawaban dalam JSON valid tanpa markdown, tanpa backticks, dengan struktur:
{
  "namaMakananPerkiraan": "",
  "komposisiTerlihat": "",
  "bahanBumbuKemungkinan": "",
  "perkiraanKalori": "",
  "kualitasGizi": "",
  "peringatanAlergi": "",
  "saranPorsi": "",
  "saranOlahragaAdaptif": "",
  "alternatifLebihSehat": "",
  "saranLebihSeimbang": "",
  "catatan": "Analisis foto ini bersifat perkiraan edukatif, bukan pengganti penilaian ahli gizi."
}

Gunakan bahasa Indonesia yang singkat, hangat, realistis, dan tidak menghakimi.
`;

  const imagePart = dataUrlToGeminiImagePart(imageDataUrl);
  return generateGeminiContent(apiKey, [{ text: prompt }, imagePart]);
}

async function analyzeBmiWithGemini(profile, apiKey) {
  const userProfile = getProfile();
  const prompt = `
Kamu adalah NutriLens AI.
Pengguna memiliki data:
- Berat: ${profile.weight} kg
- Tinggi: ${profile.height} cm
- Usia: ${profile.age || "tidak diisi"}
- Aktivitas: ${profile.activity}
- BMI: ${profile.bmi}
- Kategori BMI: ${profile.category}
- Tujuan: ${userProfile.goal}
- Diet: ${userProfile.diet}
- Alergi: ${userProfile.allergies || "tidak diisi"}

Berikan jawaban dalam JSON valid tanpa markdown, tanpa backticks, dengan struktur:
{
  "bmi": "${profile.bmi}",
  "kategori": "${profile.category}",
  "ringkasan": "",
  "jadwalMakanHarian": "",
  "menuSarapan": "",
  "menuCamilan": "",
  "menuMakanSiang": "",
  "menuMakanMalam": "",
  "panduanOlahraga": "",
  "targetRingan": "",
  "catatan": "BMI adalah indikator umum dan tidak menggantikan evaluasi medis profesional."
}

Gunakan bahasa Indonesia yang ringan, praktis, dan tidak menghakimi. Jangan menyarankan obat.
`;

  return generateGeminiContent(apiKey, [{ text: prompt }]);
}

async function analyzeHydrationWithGemini(profile, apiKey) {
  const prompt = `
Kamu adalah NutriLens AI.
Pengguna memiliki data:
- Berat: ${profile.weight} kg
- Air yang sudah diminum hari ini: ${profile.water} ml
- Olahraga: ${profile.exercise} menit
- Cuaca: ${profile.weather}
- Target hidrasi perkiraan: ${profile.target} ml
- Sisa target hari ini: ${profile.remaining} ml

Berikan jawaban dalam JSON valid tanpa markdown, tanpa backticks, dengan struktur:
{
  "targetHidrasi": "${profile.target} ml",
  "statusHariIni": "",
  "sisaTarget": "${profile.remaining} ml",
  "jadwalMinum": "",
  "rekomendasiMinuman": "",
  "tipsRingan": "",
  "catatan": "Kebutuhan cairan setiap orang bisa berbeda, terutama pada kondisi medis tertentu."
}

Gunakan bahasa Indonesia yang singkat, personal, dan realistis. Jangan menyarankan obat.
`;

  return generateGeminiContent(apiKey, [{ text: prompt }]);
}

async function analyzeFastingWithGemini(profile, apiKey) {
  const prompt = `
Kamu adalah DailyCare AI.
Pengguna menjalankan intermittent fasting:
- Target: ${profile.targetHours} jam
- Berjalan: ${profile.elapsedText}
- Sisa: ${profile.remainingText}
- Progres: ${profile.progress}%

Berikan jawaban dalam JSON valid tanpa markdown, tanpa backticks, dengan struktur:
{
  "statusPuasa": "",
  "sisaWaktu": "${profile.remainingText}",
  "saranSaatPuasa": "",
  "saranBukaPuasa": "",
  "pengingat": "",
  "catatan": "Puasa tidak cocok untuk semua orang. Jika punya kondisi medis tertentu, konsultasikan dengan profesional."
}
Gunakan bahasa Indonesia yang singkat dan realistis. Jangan menyarankan obat.
`;

  return generateGeminiContent(apiKey, [{ text: prompt }]);
}

async function analyzeQuestWithGemini(profile, apiKey) {
  const prompt = `
Kamu adalah DailyCare AI.
Data gamifikasi pengguna:
- Level: ${profile.level}
- XP: ${profile.xp}
- Quest selesai: ${profile.doneQuests}
- Total quest: ${profile.totalQuests}

Berikan jawaban dalam JSON valid tanpa markdown, tanpa backticks, dengan struktur:
{
  "ringkasanProgres": "",
  "questPrioritasBesok": "",
  "badgeLayakDidapat": "",
  "strategiKonsisten": "",
  "motivasi": ""
}
Gunakan bahasa Indonesia yang hangat dan tidak menghakimi.
`;

  return generateGeminiContent(apiKey, [{ text: prompt }]);
}

async function generateGeminiContent(apiKey, parts) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      contents: [
        {
          parts
        }
      ]
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "Gagal menghubungi Gemini API.");
  }

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error("Respons AI kosong.");
  }

  return text;
}

function parseAIResponse(text) {
  try {
    const cleaned = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    return {
      success: true,
      data: JSON.parse(cleaned),
      raw: text
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      raw: text
    };
  }
}

function getMoodClass(category = "") {
  const lower = category.toLowerCase();

  if (lower.includes("senang")) return "mood-green";
  if (lower.includes("netral") || lower.includes("biasa")) return "mood-blue";
  if (lower.includes("lelah") || lower.includes("capek")) return "mood-yellow";
  if (lower.includes("cemas")) return "mood-red";
  if (lower.includes("sedih")) return "mood-cyan";
  if (lower.includes("kesal") || lower.includes("marah")) return "mood-coral";
  if (lower.includes("campuran")) return "mood-purple";

  return "mood-default";
}

function showMessage(type, message) {
  messageBox.innerHTML = `
    <div class="message ${escapeHTML(type)}" role="status">
      ${escapeHTML(message)}
    </div>
  `;
}

async function startFoodCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    const message = "Browser ini tidak mendukung akses kamera. Coba gunakan Chrome/Edge terbaru.";
    updateCameraStatus(message);
    showMessage("error", message);
    return;
  }

  try {
    stopFoodCamera(false);
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });

    cameraPreview.srcObject = cameraStream;
    cameraPreview.hidden = false;
    capturedFoodImage.hidden = true;
    startCameraBtn.disabled = true;
    captureFoodBtn.disabled = false;
    stopCameraBtn.disabled = false;
    updateCameraStatus("Kamera aktif. Arahkan ke makanan lalu ambil foto.");
    showMessage("success", "Kamera Scan Food aktif.");
  } catch (error) {
    const message = getCameraErrorMessage(error);
    updateCameraStatus(message);
    showMessage("error", message);
  }
}

function captureFoodPhoto() {
  if (!cameraStream || !cameraPreview.videoWidth) {
    const message = "Kamera belum siap. Tunggu preview muncul, lalu coba ambil foto lagi.";
    updateCameraStatus(message);
    showMessage("error", message);
    return;
  }

  foodCanvas.width = cameraPreview.videoWidth;
  foodCanvas.height = cameraPreview.videoHeight;
  const context = foodCanvas.getContext("2d");
  context.drawImage(cameraPreview, 0, 0, foodCanvas.width, foodCanvas.height);

  capturedFoodImage.src = foodCanvas.toDataURL("image/png");
  capturedFoodImage.hidden = false;
  updateCameraStatus("Foto makanan berhasil diambil.");
  showMessage("success", "Foto makanan berhasil diambil.");
}

function stopFoodCamera(showStatus = true) {
  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }

  if (cameraPreview) {
    cameraPreview.srcObject = null;
  }

  startCameraBtn.disabled = false;
  captureFoodBtn.disabled = true;
  stopCameraBtn.disabled = true;

  if (showStatus) {
    updateCameraStatus("Kamera dihentikan.");
  }
}

function updateCameraStatus(message) {
  cameraStatus.textContent = message;
}

function handleFoodUpload(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    showMessage("error", "File yang diunggah harus berupa gambar makanan.");
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    capturedFoodImage.src = reader.result;
    capturedFoodImage.hidden = false;
    updateCameraStatus("Foto dari perangkat berhasil dimuat.");
    showMessage("success", "Foto makanan siap dianalisis AI.");
  };
  reader.readAsDataURL(file);
}

async function analyzeFoodPhoto() {
  const apiKey = GEMINI_API_KEY.trim();

  if (!apiKey) {
    showMessage("error", "Isi GEMINI_API_KEY di file script.js untuk menjalankan analisis AI Food.");
    return;
  }

  if (!capturedFoodImage.src || capturedFoodImage.hidden) {
    showMessage("error", "Ambil foto makanan dulu sebelum menjalankan analisis AI Food.");
    return;
  }

  setButtonLoading(analyzeFoodBtn, true, "AI menganalisis makanan...");
  showMessage("info", "NutriLens AI sedang membaca foto makanan.");

  try {
    const aiText = await analyzeFoodWithGemini(capturedFoodImage.src, apiKey);
    handleToolAIResult("Hasil Scan Food AI", aiText);
    addActivityLog("Scan Food", "Foto makanan dianalisis AI.", estimateCaloriesFromText(aiText));
    showMessage("success", "Analisis makanan selesai.");
  } catch (error) {
    showMessage("error", getFriendlyError(error));
  } finally {
    setButtonLoading(analyzeFoodBtn, false, "Analisis AI Food");
  }
}

async function analyzeBmi() {
  const apiKey = GEMINI_API_KEY.trim();
  const weight = Number(weightInput.value);
  const height = Number(heightInput.value);
  const age = Number(ageInput.value);
  const activity = activityInput.value;

  if (!apiKey) {
    showMessage("error", "Isi GEMINI_API_KEY di file script.js untuk menjalankan analisis BMI AI.");
    return;
  }

  if (!weight || !height) {
    showMessage("error", "Isi berat dan tinggi badan terlebih dahulu.");
    return;
  }

  const bmi = calculateBmi(weight, height);
  const category = getBmiCategory(bmi);
  bmiOutput.textContent = `BMI kamu ${bmi} (${category}). AI sedang siap memberi panduan.`;

  setButtonLoading(analyzeBmiBtn, true, "AI menganalisis BMI...");
  showMessage("info", "NutriLens AI sedang membaca data BMI.");

  try {
    const aiText = await analyzeBmiWithGemini({ weight, height, age, activity, bmi, category }, apiKey);
    handleToolAIResult("Hasil BMI AI", aiText);
    addActivityLog("BMI", `BMI ${bmi} (${category})`, 0, bmi);
    showMessage("success", "Analisis BMI selesai.");
  } catch (error) {
    showMessage("error", getFriendlyError(error));
  } finally {
    setButtonLoading(analyzeBmiBtn, false, "Analisis BMI AI");
  }
}

async function analyzeHydration() {
  const apiKey = GEMINI_API_KEY.trim();
  const weight = Number(hydrationWeightInput.value);
  const water = Number(waterInput.value || 0);
  const exercise = Number(exerciseInput.value || 0);
  const weather = weatherInput.value;

  if (!apiKey) {
    showMessage("error", "Isi GEMINI_API_KEY di file script.js untuk menjalankan analisis Hydration AI.");
    return;
  }

  if (!weight) {
    showMessage("error", "Isi berat badan terlebih dahulu untuk menghitung kebutuhan hidrasi.");
    return;
  }

  const target = calculateHydrationTarget(weight, exercise, weather);
  const remaining = Math.max(target - water, 0);
  hydrationOutput.textContent = `Target perkiraan ${target} ml. Sisa hari ini sekitar ${remaining} ml.`;

  setButtonLoading(analyzeHydrationBtn, true, "AI menganalisis hidrasi...");
  showMessage("info", "NutriLens AI sedang membuat panduan hidrasi.");

  try {
    const aiText = await analyzeHydrationWithGemini({ weight, water, exercise, weather, target, remaining }, apiKey);
    handleToolAIResult("Hasil Hydration AI", aiText);
    addActivityLog("Hydration", `Minum ${water} ml dari target ${target} ml.`, 0);
    showMessage("success", "Analisis hidrasi selesai.");
  } catch (error) {
    showMessage("error", getFriendlyError(error));
  } finally {
    setButtonLoading(analyzeHydrationBtn, false, "Analisis Hydration AI");
  }
}

function saveProfile() {
  const profile = getProfile();
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  showMessage("success", "Profil strategi sehat tersimpan dan akan dipakai oleh analisis AI.");
}

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY));
    if (!saved) return;
    goalInput.value = saved.goal || "menjaga berat badan";
    dietInput.value = saved.diet || "seimbang";
    allergyInput.value = saved.allergies || "";
    profileNoteInput.value = saved.note || "";
  } catch (error) {
    localStorage.removeItem(PROFILE_KEY);
  }
}

function getProfile() {
  return {
    goal: goalInput.value,
    diet: dietInput.value,
    allergies: allergyInput.value.trim(),
    note: profileNoteInput.value.trim()
  };
}

function addWater(amount) {
  hydrationMl += amount;
  waterInput.value = hydrationMl;
  updateHydrationVisual();
  addActivityLog("Hydration", `Tambah air ${amount} ml. Total ${hydrationMl} ml.`, 0);
}

function resetWater() {
  hydrationMl = 0;
  waterInput.value = "";
  updateHydrationVisual();
  showMessage("info", "Progres hidrasi hari ini direset.");
}

function updateHydrationVisual() {
  const weight = Number(hydrationWeightInput.value || 60);
  const exercise = Number(exerciseInput.value || 0);
  const weather = weatherInput.value || "normal";
  const target = calculateHydrationTarget(weight, exercise, weather);
  const water = Number(waterInput.value || hydrationMl || 0);
  hydrationMl = water;
  const percent = Math.min(Math.round((water / target) * 100), 100);
  waterFill.style.height = `${percent}%`;
  waterPercent.textContent = `${percent}%`;
}

function startFasting() {
  const targetHours = Number(customFastingInput.value || fastingTargetInput.value);
  const startedAt = Date.now();
  localStorage.setItem(FASTING_KEY, JSON.stringify({ startedAt, targetHours }));
  tickFasting();
  fastingInterval = setInterval(tickFasting, 1000);
  addActivityLog("Fasting", `Mulai puasa ${targetHours} jam.`, 0);
  showMessage("success", "Fasting Mode dimulai.");
}

function stopFasting() {
  localStorage.removeItem(FASTING_KEY);
  clearInterval(fastingInterval);
  fastingTimer.textContent = "00:00:00";
  fastingProgress.style.width = "0%";
  addActivityLog("Fasting", "Sesi puasa selesai/dihentikan.", 0);
  showMessage("info", "Fasting Mode dihentikan.");
}

function restoreFasting() {
  if (localStorage.getItem(FASTING_KEY)) {
    tickFasting();
    fastingInterval = setInterval(tickFasting, 1000);
  }
}

function getFastingState() {
  try {
    return JSON.parse(localStorage.getItem(FASTING_KEY));
  } catch (error) {
    return null;
  }
}

function tickFasting() {
  const state = getFastingState();
  if (!state) return;
  const elapsed = Date.now() - state.startedAt;
  const targetMs = state.targetHours * 60 * 60 * 1000;
  const remaining = Math.max(targetMs - elapsed, 0);
  const progress = Math.min(Math.round((elapsed / targetMs) * 100), 100);
  fastingTimer.textContent = formatDuration(remaining);
  fastingProgress.style.width = `${progress}%`;
}

async function analyzeFasting() {
  const apiKey = GEMINI_API_KEY.trim();
  const state = getFastingState();

  if (!apiKey) {
    showMessage("error", "Isi GEMINI_API_KEY di file script.js untuk menjalankan analisis Fasting AI.");
    return;
  }

  if (!state) {
    showMessage("error", "Mulai Fasting Mode terlebih dahulu.");
    return;
  }

  const elapsed = Date.now() - state.startedAt;
  const targetMs = state.targetHours * 60 * 60 * 1000;
  const remaining = Math.max(targetMs - elapsed, 0);
  const progress = Math.min(Math.round((elapsed / targetMs) * 100), 100);

  setButtonLoading(analyzeFastingBtn, true, "AI menganalisis fasting...");

  try {
    const aiText = await analyzeFastingWithGemini({
      targetHours: state.targetHours,
      elapsedText: formatDuration(elapsed),
      remainingText: formatDuration(remaining),
      progress
    }, apiKey);
    handleToolAIResult("Hasil Fasting AI", aiText);
    showMessage("success", "Analisis fasting selesai.");
  } catch (error) {
    showMessage("error", getFriendlyError(error));
  } finally {
    setButtonLoading(analyzeFastingBtn, false, "Analisis Fasting AI");
  }
}

function updateQuestState(shouldLog = false) {
  const xp = [...questChecks].reduce((total, check) => total + (check.checked ? Number(check.dataset.xp) : 0), 0);
  const level = Math.floor(xp / 50) + 1;
  const doneQuests = [...questChecks].filter((check) => check.checked).length;
  localStorage.setItem(QUEST_KEY, JSON.stringify({ xp, checked: [...questChecks].map((check) => check.checked) }));
  levelText.textContent = `Level ${level}`;
  xpText.textContent = `${xp} XP`;
  badgeShelf.textContent = xp >= 70 ? "Badge: Konsisten Sehat" : xp >= 35 ? "Badge: Pemula Tangguh" : "Badge akan muncul saat XP naik.";
  if (shouldLog) {
    addActivityLog("Quest", `${doneQuests} quest selesai. XP ${xp}.`, 0);
  }
}

function loadQuestState() {
  try {
    const state = JSON.parse(localStorage.getItem(QUEST_KEY));
    if (state?.checked) {
      questChecks.forEach((check, index) => {
        check.checked = Boolean(state.checked[index]);
      });
    }
  } catch (error) {
    localStorage.removeItem(QUEST_KEY);
  }
  updateQuestState(false);
}

async function analyzeQuests() {
  const apiKey = GEMINI_API_KEY.trim();
  const xp = [...questChecks].reduce((total, check) => total + (check.checked ? Number(check.dataset.xp) : 0), 0);
  const doneQuests = [...questChecks].filter((check) => check.checked).length;

  if (!apiKey) {
    showMessage("error", "Isi GEMINI_API_KEY di file script.js untuk menjalankan analisis Quest AI.");
    return;
  }

  setButtonLoading(analyzeQuestBtn, true, "AI menganalisis quest...");

  try {
    const aiText = await analyzeQuestWithGemini({
      level: Math.floor(xp / 50) + 1,
      xp,
      doneQuests,
      totalQuests: questChecks.length
    }, apiKey);
    handleToolAIResult("Hasil Quest AI", aiText);
    showMessage("success", "Analisis quest selesai.");
  } catch (error) {
    showMessage("error", getFriendlyError(error));
  } finally {
    setButtonLoading(analyzeQuestBtn, false, "Analisis Quest AI");
  }
}

function clearMessage() {
  messageBox.innerHTML = "";
}

function setLoading(isLoading) {
  analyzeBtn.disabled = isLoading;
  analyzeBtn.textContent = isLoading ? "CalmLens sedang membaca mood..." : "Analisis Mood Saya";
}

function renderParsedResult(data) {
  const moodClass = getMoodClass(data.kategoriMood || data.moodUtama || "");

  const cards = [
    ["Mood Utama", data.moodUtama, false],
    ["Kategori Mood", data.kategoriMood, false],
    ["Ringkasan Kondisi", data.ringkasan, true],
    ["Kemungkinan Penyebab", data.penyebabKemungkinan, false],
    ["Solusi Sehat", data.solusiSehat, false],
    ["Makanan & Minuman", data.rekomendasiMakananMinuman, false],
    ["Aktivitas Ringan", data.aktivitasRingan, false],
    ["Motivasi Hari Ini", data.motivasi, false],
    ["Catatan", data.catatan, true]
  ];

  resultSection.innerHTML = `
    <div class="result-header">
      <h2>Hasil CalmLens AI</h2>
      <span class="mood-pill ${moodClass}">${escapeHTML(data.kategoriMood || "Mood terbaca")}</span>
    </div>
    <div class="result-grid">
      ${cards.map(([title, value, wide]) => `
        <article class="card result-card ${wide ? "wide" : ""}">
          <h3>${escapeHTML(title)}</h3>
          <p>${escapeHTML(value || "Belum tersedia.")}</p>
        </article>
      `).join("")}
    </div>
  `;
}

function renderRawResult(text) {
  resultSection.innerHTML = `
    <div class="result-header">
      <h2>Hasil Mentah AI</h2>
      <span class="mood-pill mood-default">Perlu dibaca manual</span>
    </div>
    <article class="card raw-result">${escapeHTML(text)}</article>
  `;
}

function handleToolAIResult(title, aiText) {
  const parsed = parseAIResponse(aiText);
  latestResultText = parsed.success ? formatGenericResultForCopy(parsed.data) : aiText;

  if (parsed.success) {
    renderGenericResult(title, parsed.data);
  } else {
    renderRawResult(aiText);
    showMessage("info", "AI merespons, tetapi JSON tidak terbaca rapi. Hasil mentah tetap ditampilkan.");
  }
}

function renderGenericResult(title, data) {
  const entries = Object.entries(data);

  resultSection.innerHTML = `
    <div class="result-header">
      <h2>${escapeHTML(title)}</h2>
      <span class="mood-pill mood-green">AI Analysis</span>
    </div>
    <div class="result-grid">
      ${entries.map(([key, value], index) => `
        <article class="card result-card ${index === entries.length - 1 ? "wide" : ""}">
          <h3>${escapeHTML(labelFromKey(key))}</h3>
          <p>${escapeHTML(value || "Belum tersedia.")}</p>
        </article>
      `).join("")}
    </div>
  `;
}

function calculateBmi(weight, heightCm) {
  const heightM = heightCm / 100;
  return Number((weight / (heightM * heightM)).toFixed(1));
}

function getBmiCategory(bmi) {
  if (bmi < 18.5) return "Berat badan kurang";
  if (bmi < 25) return "Normal";
  if (bmi < 30) return "Berat badan berlebih";
  return "Obesitas";
}

function calculateHydrationTarget(weight, exerciseMinutes, weather) {
  let target = weight * 35;
  target += exerciseMinutes * 10;

  if (weather === "panas") {
    target += 350;
  }

  if (weather === "dingin") {
    target -= 150;
  }

  return Math.max(Math.round(target / 50) * 50, 1200);
}

function dataUrlToGeminiImagePart(dataUrl) {
  const [meta, base64Data] = dataUrl.split(",");
  const mimeType = meta.match(/data:(.*);base64/)?.[1] || "image/png";

  return {
    inline_data: {
      mime_type: mimeType,
      data: base64Data
    }
  };
}

function setButtonLoading(button, isLoading, text) {
  button.disabled = isLoading;
  button.textContent = text;
}

function formatDuration(ms) {
  const totalSeconds = Math.max(Math.floor(ms / 1000), 0);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

function addActivityLog(type, detail, calories = 0, bmi = null) {
  const logs = getActivityLogs();
  logs.unshift({
    type,
    detail,
    calories,
    bmi,
    date: new Date().toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })
  });
  localStorage.setItem(LOG_KEY, JSON.stringify(logs.slice(0, 20)));
  renderActivityDashboard();
}

function getActivityLogs() {
  try {
    return JSON.parse(localStorage.getItem(LOG_KEY)) || [];
  } catch (error) {
    return [];
  }
}

function renderActivityDashboard() {
  const logs = getActivityLogs();
  renderLineChart(bmiChart, logs.filter((log) => log.bmi).map((log) => log.bmi).reverse(), "BMI");
  renderBarChart(calorieChart, logs.filter((log) => log.calories).map((log) => log.calories).slice(0, 7).reverse(), "Kalori");

  if (!logs.length) {
    activityLog.textContent = "Belum ada log aktivitas.";
    return;
  }

  activityLog.innerHTML = logs.slice(0, 6).map((log) => `
    <div class="log-item">
      <strong>${escapeHTML(log.type)}</strong>
      <p>${escapeHTML(log.detail)}</p>
      <small>${escapeHTML(log.date)}</small>
    </div>
  `).join("");
}

function renderLineChart(canvas, values, label) {
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  drawChartBase(ctx, width, height, label);

  if (!values.length) return;

  const min = Math.min(...values, 18);
  const max = Math.max(...values, 35);
  ctx.strokeStyle = "#6B8DFF";
  ctx.lineWidth = 6;
  ctx.beginPath();
  values.forEach((value, index) => {
    const x = 40 + (index * (width - 80)) / Math.max(values.length - 1, 1);
    const y = height - 38 - ((value - min) / Math.max(max - min, 1)) * (height - 76);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function renderBarChart(canvas, values, label) {
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  drawChartBase(ctx, width, height, label);

  if (!values.length) return;

  const max = Math.max(...values, 500);
  const barWidth = (width - 80) / values.length - 10;
  values.forEach((value, index) => {
    const barHeight = (value / max) * (height - 80);
    const x = 45 + index * (barWidth + 10);
    const y = height - 36 - barHeight;
    ctx.fillStyle = "#FFD100";
    ctx.fillRect(x, y, barWidth, barHeight);
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, barWidth, barHeight);
  });
}

function drawChartBase(ctx, width, height, label) {
  ctx.fillStyle = "#FFF4E0";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, width, height);
  ctx.fillStyle = "#111111";
  ctx.font = "900 18px Arial";
  ctx.fillText(label, 18, 28);
}

function estimateCaloriesFromText(text) {
  const match = text.match(/(\d{2,4})\s*(kkal|kalori|calories|cal)/i);
  return match ? Number(match[1]) : 0;
}

function saveHistory(mood, result) {
  const history = getHistory();
  history.unshift({
    date: new Date().toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short"
    }),
    mood,
    result
  });

  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20)));
}

function getHistory() {
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    return [];
  }
}

function renderHistory() {
  const history = getHistory();
  const latest = history.slice(0, 3);

  if (!latest.length) {
    historySection.innerHTML = `
      <div class="history-header">
        <h2>Riwayat Mood</h2>
      </div>
      <article class="card history-card">
        <p class="history-mood">Belum ada riwayat. Analisis pertama akan muncul di sini.</p>
      </article>
    `;
    return;
  }

  historySection.innerHTML = `
    <div class="history-header">
      <h2>Riwayat Mood</h2>
      <button class="clear-history-btn" id="clearHistoryBtn" type="button">Hapus Riwayat</button>
    </div>
    <div class="history-list">
      ${latest.map((item) => `
        <article class="card history-card">
          <span class="history-date">${escapeHTML(item.date)}</span>
          <p class="history-mood">${escapeHTML(truncate(item.mood, 80))}</p>
          <p class="history-label">${escapeHTML(getHistoryLabel(item.result))}</p>
        </article>
      `).join("")}
    </div>
  `;

  document.getElementById("clearHistoryBtn").addEventListener("click", () => {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
    showMessage("success", "Riwayat mood sudah dihapus.");
  });
}

function getHistoryLabel(result) {
  if (typeof result === "string") {
    return "Hasil mentah AI";
  }

  return result?.moodUtama || result?.kategoriMood || "Mood tersimpan";
}

function applySavedTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  const isDark = savedTheme === "dark";
  document.body.classList.toggle("dark", isDark);
  updateDarkModeButton(isDark);
}

function updateDarkModeButton(isDark) {
  darkModeBtn.textContent = isDark ? "Light Mode" : "Dark Mode";
  darkModeBtn.setAttribute("aria-pressed", String(isDark));
}

function formatResultForCopy(data) {
  return [
    `Mood Utama: ${data.moodUtama || "-"}`,
    `Kategori Mood: ${data.kategoriMood || "-"}`,
    `Ringkasan Kondisi: ${data.ringkasan || "-"}`,
    `Kemungkinan Penyebab: ${data.penyebabKemungkinan || "-"}`,
    `Solusi Sehat: ${data.solusiSehat || "-"}`,
    `Makanan & Minuman: ${data.rekomendasiMakananMinuman || "-"}`,
    `Aktivitas Ringan: ${data.aktivitasRingan || "-"}`,
    `Motivasi Hari Ini: ${data.motivasi || "-"}`,
    `Catatan: ${data.catatan || "-"}`
  ].join("\n");
}

function formatGenericResultForCopy(data) {
  return Object.entries(data)
    .map(([key, value]) => `${labelFromKey(key)}: ${value || "-"}`)
    .join("\n");
}

function labelFromKey(key) {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (char) => char.toUpperCase())
    .trim();
}

function getCameraErrorMessage(error) {
  const name = error?.name || "";

  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Izin kamera ditolak. Beri izin kamera dari browser, lalu coba lagi.";
  }

  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "Kamera tidak ditemukan di perangkat ini.";
  }

  if (name === "NotReadableError" || name === "TrackStartError") {
    return "Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.";
  }

  if (!window.isSecureContext) {
    return "Akses kamera biasanya butuh halaman aman. Jika file langsung diblokir, jalankan lewat localhost.";
  }

  return "Kamera belum bisa dibuka. Periksa izin browser dan perangkat kamera.";
}

function getFriendlyError(error) {
  const message = error?.message || "";
  const lower = message.toLowerCase();

  if (lower.includes("api key") || lower.includes("key not valid") || lower.includes("permission")) {
    return "API key tidak valid atau tidak punya akses. Periksa kembali Gemini API Key kamu.";
  }

  if (lower.includes("failed to fetch") || lower.includes("network")) {
    return "Koneksi internet bermasalah atau Gemini API tidak bisa dijangkau saat ini.";
  }

  if (lower.includes("respons ai kosong")) {
    return "Respons AI kosong. Coba ulangi dengan cerita mood yang lebih jelas.";
  }

  return message || "Terjadi kesalahan saat menganalisis mood.";
}

function truncate(text, maxLength) {
  if (!text || text.length <= maxLength) {
    return text || "";
  }

  return `${text.slice(0, maxLength - 3)}...`;
}

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
