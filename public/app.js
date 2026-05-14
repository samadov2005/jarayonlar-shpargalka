const state = {
  questions: [],
  filtered: [],
  selectedId: null,
  filter: "all",
  query: ""
};

const els = {
  input: document.querySelector("#searchInput"),
  form: document.querySelector("#searchForm"),
  suggestions: document.querySelector("#suggestions"),
  results: document.querySelector("#results"),
  panel: document.querySelector("#answerPanel"),
  stats: document.querySelector("#stats"),
  filters: document.querySelectorAll(".filter")
};

const clean = (text = "") => text
  .toLowerCase()
  .replace(/[’‘`]/g, "'")
  .replace(/[“”]/g, '"')
  .replace(/[^a-z0-9а-яёўғқҳʼ'"\s]/gi, " ")
  .replace(/\s+/g, " ")
  .trim();

const words = text => clean(text).split(" ").filter(Boolean);
const escapeHtml = text => String(text ?? "").replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
}[ch]));

function isTheory(q) {
  return q.number === "1" && q.images.length === 0 && q.tables.length === 0;
}

function scoreQuestion(q, query) {
  if (!query) return 1;
  const source = clean([q.question, ...q.body].join(" "));
  const queryWords = words(query);
  let score = 0;
  for (const word of queryWords) {
    if (source.includes(word)) score += word.length > 4 ? 4 : 2;
    for (const part of source.split(" ")) {
      if (part.startsWith(word) || word.startsWith(part)) score += 1;
    }
  }
  if (source.includes(clean(query))) score += 8;
  return score;
}

function applyFilters() {
  const query = state.query;
  state.filtered = state.questions
    .map(q => ({ ...q, score: scoreQuestion(q, query) }))
    .filter(q => q.score > 0)
    .filter(q => state.filter === "all" || (state.filter === "theory" ? isTheory(q) : !isTheory(q)))
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  renderResults();
  renderSuggestions();
}

function renderStats() {
  const theory = state.questions.filter(isTheory).length;
  const practice = state.questions.length - theory;
  els.stats.innerHTML = `<strong>${state.questions.length}</strong> ta savol: ${theory} ta nazariy, ${practice} ta amaliy. Rasmli shartlar Word fayldan olindi.`;
}

function renderResults() {
  const list = state.filtered.slice(0, 80);
  els.results.innerHTML = list.map(q => `
    <button class="result-card ${q.id === state.selectedId ? "active" : ""}" data-id="${q.id}">
      <span class="badge">${isTheory(q) ? "Nazariy" : "Amaliy"} · ${q.id.toUpperCase()}</span>
      <div>${highlight(q.question, state.query)}</div>
    </button>
  `).join("") || `<div class="stats">Mos savol topilmadi. Boshqa kalit so‘z yozib ko‘ring.</div>`;
}

function renderSuggestions() {
  if (!state.query) {
    els.suggestions.classList.remove("open");
    els.suggestions.innerHTML = "";
    return;
  }
  const suggestions = state.filtered.slice(0, 8);
  els.suggestions.innerHTML = suggestions.map(q => `
    <button type="button" class="suggestion" data-id="${q.id}">
      ${highlight(q.question, state.query)}
    </button>
  `).join("");
  els.suggestions.classList.toggle("open", suggestions.length > 0);
}

function highlight(text, query) {
  const safe = escapeHtml(text);
  const terms = words(query).filter(w => w.length > 2).slice(0, 5);
  if (!terms.length) return safe;
  let out = safe;
  for (const term of terms) {
    out = out.replace(new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"), "<mark>$1</mark>");
  }
  return out;
}

function selectQuestion(id, options = {}) {
  const q = state.questions.find(item => item.id === id);
  if (!q) return;
  state.selectedId = id;
  renderResults();
  renderAnswer(q);
  els.suggestions.classList.remove("open");
  if (options.scrollToAnswer && window.matchMedia("(max-width: 860px)").matches) {
    requestAnimationFrame(() => {
      els.panel.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
}

function topicFor(question) {
  const q = clean(question);
  if (q.includes("dinamik")) return "dynamic";
  if (q.includes("simpleks")) return "simplex";
  if (q.includes("grafik") && q.includes("chiziqli")) return "lpGraph";
  if (q.includes("chiziqli dasturlash") && q.includes("butun")) return "integer";
  if (q.includes("butun sonli")) return "integer";
  if (q.includes("chiziqli dasturlash")) return "lp";
  if (q.includes("transport") && q.includes("ochiq")) return "transportOpen";
  if (q.includes("shimoliy")) return "northWest";
  if (q.includes("minimal xarajat")) return "leastCost";
  if (q.includes("potensial")) return "potential";
  if (q.includes("transport")) return "transport";
  if (q.includes("matrisali") && q.includes("minimaks")) return "minimax";
  if (q.includes("matrisali") || q.includes("aralash") || q.includes("egar") || q.includes("o'yin") || q.includes("oyinnig")) return "game";
  if (q.includes("jarimali")) return "queuePenalty";
  if (q.includes("jarimasiz") || q.includes("direktor")) return "director";
  if (q.includes("markov")) return "markov";
  if (q.includes("pochtal") || q.includes("kommivoyajer") || q.includes("marshrut")) return "route";
  if (q.includes("ommaviy xizmat") || q.includes("navbat")) return "queue";
  return "general";
}

function theoryAnswer(question) {
  const topic = topicFor(question);
  const specifics = {
    dynamic: "Dinamik dasturlash ko‘p bosqichli qaror qabul qilish masalalarini yechishda qo‘llanadi. Masala holatlar, bosqichlar, boshqaruv qarorlari va Bellman optimalik tamoyili orqali yoziladi. Har bir bosqichda qabul qilingan qaror keyingi holatga ta’sir qiladi, shuning uchun yechim oxirgi maqsad funksiyasini optimallashtiruvchi rekurrent munosabatlar yordamida topiladi.",
    lp: "Chiziqli dasturlashda maqsad funksiyasi ham, cheklovlar ham chiziqli bo‘ladi. Masala odatda z = c1x1 + c2x2 + ... + cnxn ni maksimum yoki minimum qilish, Ax <= b, Ax = b yoki Ax >= b turidagi cheklovlar va xj >= 0 shartlari bilan beriladi. Ishlab chiqarish, resurs taqsimoti, reja tuzish va xarajatni kamaytirish kabi masalalar shu modelga keltiriladi.",
    lpGraph: "Grafik usul ikki noma’lumli chiziqli dasturlash masalalarida qulay. Avval har bir tengsizlik koordinata tekisligida yarim tekislik sifatida belgilanadi, ularning kesishmasi ruxsat etilgan sohani beradi. Optimal yechim ruxsat etilgan ko‘pburchakning uchlaridan birida bo‘ladi, shuning uchun uch nuqtalar topilib maqsad funksiyasiga qo‘yiladi.",
    simplex: "Simpleks usul chiziqli dasturlash masalasini jadval ko‘rinishida iteratsion yechadi. Cheklovlarga qo‘shimcha o‘zgaruvchilar kiritilib boshlang‘ich tayanch reja olinadi. Keyin maqsad satridagi baholar bo‘yicha kiruvchi ustun va nisbatlar bo‘yicha chiquvchi satr tanlanadi. Pivot amali bajarilib, optimal shart bajarilguncha jadval yangilanadi.",
    integer: "Butun sonli dasturlashda ayrim yoki barcha o‘zgaruvchilar butun qiymat qabul qilishi kerak. Bu shart oddiy chiziqli dasturlashdan muhim farq qiladi, chunki optimal nuqta ruxsat etilgan ko‘pburchak uchida emas, balki ichidagi butun koordinatali nuqtada bo‘lishi mumkin. Grafik yechimda avval soha chiziladi, keyin undagi butun nuqtalar tekshiriladi.",
    transport: "Transport masalasi bir nechta ta’minotchidan bir nechta iste’molchiga yukni minimal xarajat bilan yetkazish rejasini topadi. Modelda <span class=\"math\">a<sub>i</sub></span> zaxiralar, <span class=\"math\">b<sub>j</sub></span> talablar, <span class=\"math\">c<sub>ij</sub></span> birlik tashish xarajatlari va <span class=\"math\">x<sub>ij</sub></span> tashiladigan miqdorlar qatnashadi. Yopiq masalada umumiy zaxira talabga teng bo‘ladi; aks holda soxta qator yoki ustun kiritiladi.",
    transportOpen: "Ochiq transport masalasida jami taklif va jami talab teng bo‘lmaydi. Agar taklif talabdan ko‘p bo‘lsa, talabni to‘ldirish uchun nol xarajatli soxta iste’molchi qo‘shiladi. Agar talab taklifdan ko‘p bo‘lsa, nol xarajatli soxta ta’minotchi qo‘shiladi. Shundan keyin masala yopiq holga kelib, odatiy transport algoritmlari bilan yechiladi.",
    northWest: "Shimoliy-g‘arbiy burchak usuli transport masalasida boshlang‘ich tayanch rejani tez topadi. Jadvalning chap yuqori katagidan boshlanib, ta’minot va talabdan kichigi ajratiladi. Nolga aylangan qator yoki ustun yopiladi va jarayon pastga yoki o‘ngga siljib davom ettiriladi. Usul xarajatlarni hisobga olmaydi, lekin tayanch rejani oddiy beradi.",
    leastCost: "Minimal xarajatlar usuli boshlang‘ich transport rejasini xarajatlar matritsasidagi eng kichik <span class=\"math\">c<sub>ij</sub></span> elementdan boshlaydi. Har safar eng arzon ochiq katak tanlanadi, unga ta’minot va talabdan kichik miqdor joylashtiriladi, so‘ng mos qator yoki ustun yopiladi. Bu reja ko‘pincha shimoliy-g‘arbiy usuldan yaxshiroq boshlang‘ich qiymat beradi.",
    potential: "Potensiallar usuli transport masalasining optimal rejasini tekshiradi va yaxshilaydi. Band kataklar uchun <span class=\"math\">u<sub>i</sub> + v<sub>j</sub> = c<sub>ij</sub></span> tenglamalari tuzilib potensiallar topiladi. Bo‘sh kataklarda <span class=\"math\">&Delta;<sub>ij</sub> = c<sub>ij</sub> - u<sub>i</sub> - v<sub>j</sub></span> hisoblanadi. Minimallashtirishda barcha <span class=\"math\">&Delta;<sub>ij</sub> &ge; 0</span> bo‘lsa reja optimal, aks holda yopiq kontur orqali reja yaxshilanadi.",
    game: "Matrisali o‘yinlarda ikki tomonning manfaatlari qarama-qarshi bo‘ladi va yutuq matritsa orqali beriladi. Birinchi o‘yinchi yutuqni oshirishga, ikkinchi o‘yinchi esa kamaytirishga intiladi. Sof strategiyada qator minimumlari va ustun maksimumlari tekshiriladi; ular teng bo‘lsa egar nuqta mavjud. Egar nuqta yo‘q bo‘lsa aralash strategiyalar ehtimollar orqali topiladi.",
    minimax: "Minimaks strategiyasi noaniqlik va raqib qarshiligida kafolatlangan natijani tanlash tamoyilidir. Qator o‘yinchisi har bir qatorning eng yomon natijasini ko‘rib, shular ichidan eng kattasini tanlaydi. Ustun o‘yinchisi esa har bir ustunning eng yomon natijasini ko‘rib, shular ichidan eng kichigini tanlaydi. Bu qiymatlar tenglashsa o‘yin bahosi aniqlanadi.",
    queuePenalty: "Jarimali ommaviy xizmat ko‘rsatish modelida kutish vaqti yoki navbat uzunligi uchun iqtisodiy yo‘qotish hisobga olinadi. Maqsad faqat xizmat ko‘rsatuvchi kanallar sonini kamaytirish emas, balki xizmat xarajati va mijoz kutishidan keladigan jarimalar yig‘indisini minimallashtirishdir. Shu sababli optimal boshqaruv umumiy xarajat funksiyasi orqali tanlanadi.",
    director: "Direktor masalasi jarimasiz kutish modelining sodda ko‘rinishi bo‘lib, ishlarni bajarish tartibini tanlash orqali jami kutish vaqtini kamaytiradi. Agar ishlar bitta xizmat ko‘rsatuvchi tomonidan ketma-ket bajarilsa, optimal tartib eng qisqa xizmat vaqtini birinchi qo‘yish qoidasiga asoslanadi. Bu qoida jami kutish vaqtini minimal qiladi.",
    markov: "Markov zanjiri kelajak holat ehtimoli faqat hozirgi holatga bog‘liq bo‘lgan tasodifiy jarayondir. O‘tish matritsasining har bir satri joriy holatni, ustunlari keyingi holatlarni bildiradi, satr elementlari yig‘indisi 1 ga teng bo‘ladi. Ertangi holat taqsimoti boshlang‘ich vektor bilan P matritsani ko‘paytirish, indingi taqsimot esa P² orqali topiladi.",
    route: "Pochtalyon va kommivoyajer masalalari graflarda eng qisqa marshrutni tanlashga oid. Pochtalyon masalasida barcha qirralardan kamida bir marta o‘tib boshlang‘ich nuqtaga qaytish talab qilinadi, kommivoyajer masalasida esa barcha shaharlar bir martadan ziyorat qilinib eng arzon sikl topiladi. Eng yaqin qo‘shni usuli har safar eng yaqin tashrif buyurilmagan tugunni tanlaydi.",
    queue: "Ommaviy xizmat ko‘rsatish nazariyasi talablar oqimi, xizmat ko‘rsatish va navbat hosil bo‘lishini o‘rganadi. Asosiy ko‘rsatkichlar kelish intensivligi, xizmat intensivligi, bandlik koeffitsienti, navbat uzunligi va kutish vaqtidir. Jarimali modelda kutish iqtisodiy baholanadi, jarimasiz modelda esa vaqt tartibi yoki xizmat intizomi orqali jarayon soddalashtirib optimallashtiriladi.",
    general: "Jarayonlar tadqiqotida masala matematik modelga keltiriladi, qaror o‘zgaruvchilari, cheklovlar, maqsad funksiyasi va optimal yechim mezoni aniqlanadi. Har bir mavzuda asosiy maqsad cheklangan resurslar sharoitida eng yaxshi qarorni topishdir."
  };
  const examples = {
    dynamic: "Masalan, korxona 3 oy davomida reklama budjetini taqsimlashi kerak bo‘lsa, har bir oy bosqich, qolgan budjet holat, reklama hajmi esa qaror bo‘ladi. Bellman tenglamasi <span class=\"math\">F<sub>k</sub>(s)=max{foyda+F<sub>k+1</sub>(s&prime;)}</span> ko‘rinishida yoziladi; bu yerda <span class=\"math\">s</span> joriy holat, <span class=\"math\">s&prime;</span> esa keyingi holatdir.",
    lp: "Masalan, sex ikkita mahsulot ishlab chiqaradi: x₁ va x₂. Foyda Z = 5x₁ + 3x₂ bo‘lsin, xomashyo cheklovi 2x₁ + x₂ ≤ 100 va vaqt cheklovi x₁ + 2x₂ ≤ 80 bo‘lsa, maqsad shu shartlarda Z ni maksimum qilishdir.",
    lpGraph: "Masalan, x₁ + x₂ ≤ 6, 2x₁ + x₂ ≤ 8, x₁,x₂ ≥ 0 bo‘lsa, avval shu chiziqlar chiziladi. Ruxsat etilgan ko‘pburchak uchlari topilib, har birida Z = 3x₁ + 2x₂ hisoblanadi; eng katta qiymat optimal nuqtani beradi.",
    simplex: "Masalan, Z = 3x₁ + 5x₂ → max, x₁ + x₂ ≤ 4, 2x₁ + x₂ ≤ 6 bo‘lsa, s₁ va s₂ qo‘shimcha o‘zgaruvchilar kiritiladi. Simpleks jadvalida kiruvchi ustun va chiquvchi satr tanlanib, optimal jadvalgacha pivot amallari bajariladi.",
    integer: "Masalan, x₁ va x₂ mahsulot soni bo‘lsa, x₁ = 2.5 ishlab chiqarish mumkin emas. Shuning uchun ruxsat etilgan sohadagi faqat (0,0), (1,0), (0,1), (1,1) kabi butun nuqtalar tekshiriladi va eng yaxshi F qiymati tanlanadi.",
    transport: "Masalan, <span class=\"math\">A<sub>1</sub></span> omborda 90 birlik, <span class=\"math\">A<sub>2</sub></span> omborda 55 birlik mahsulot bor, <span class=\"math\">B<sub>1</sub></span> va <span class=\"math\">B<sub>2</sub></span> iste’molchilar talabi 70 va 40 bo‘lsa, <span class=\"math\">x<sub>11</sub>, x<sub>12</sub>, x<sub>21</sub>, x<sub>22</sub></span> tashish miqdorlari tanlanadi. Xarajat <span class=\"math\">Z = &Sigma; c<sub>ij</sub>x<sub>ij</sub></span> orqali hisoblanadi.",
    transportOpen: "Masalan, jami zaxira 300, jami talab 260 bo‘lsa, 40 birlikli soxta iste’molchi qo‘shiladi. Unga tashish xarajati <span class=\"math\">c<sub>ij</sub> = 0</span> deb olinadi, chunki bu ortiqcha zaxirani balanslash uchun kiritilgan texnik ustundir.",
    northWest: "Masalan, birinchi katakda taklif 90, talab 70 bo‘lsa, x₁₁ = min(90,70) = 70 yoziladi. Talab yopiladi, keyingi ustunga o‘tiladi va qolgan taklif 20 yangi katakka joylashtiriladi.",
    leastCost: "Masalan, xarajatlar ichida eng kichigi c₂₁ = 1 bo‘lsa, avval x₂₁ katakka yuk ajratiladi. Shundan keyin mos qator yoki ustun yopiladi va keyingi eng arzon katak tanlanadi.",
    potential: "Masalan, band kataklar uchun <span class=\"math\">u<sub>1</sub> + v<sub>1</sub> = 2</span>, <span class=\"math\">u<sub>1</sub> + v<sub>2</sub> = 1</span> kabi tenglamalar yoziladi. Bo‘sh katakda <span class=\"math\">&Delta;<sub>ij</sub> = c<sub>ij</sub> - u<sub>i</sub> - v<sub>j</sub></span> manfiy chiqsa, reja hali optimal emas va kontur bo‘yicha qayta taqsimlanadi.",
    game: "Masalan, <span class=\"math\">A = [[5,2],[1,3]]</span> bo‘lsa, qator minimumlari 2 va 1, quyi baho <span class=\"math\">&alpha; = 2</span>; ustun maksimumlari 5 va 3, yuqori baho <span class=\"math\">&beta; = 3</span>. <span class=\"math\">&alpha; &ne; &beta;</span> bo‘lgani uchun sof egar nuqta yo‘q, aralash strategiya kerak bo‘ladi.",
    minimax: "Masalan, birinchi qatorning eng yomon natijasi 2, ikkinchi qatorniki 1 bo‘lsa, birinchi o‘yinchi 2 ni kafolatlaydigan qatorni tanlaydi. Ikkinchi o‘yinchi esa ustun maksimumlarini solishtirib eng kichik xavfni tanlaydi.",
    queuePenalty: "Masalan, bitta mijozning 1 minut kutishi 200 so‘m zarar keltirsa, jami jarima <span class=\"math\">C<sub>q</sub> = 200&middot;W</span> ko‘rinishida baholanadi. Xizmat kanali qo‘shish xarajati bilan kutish jarimasi yig‘indisi solishtiriladi.",
    director: "Masalan, xizmat vaqtlari 30, 10, 20 bo‘lsa, joriy kutishlar 0, 30, 40 va yig‘indi 70. Optimal tartib 10, 20, 30 bo‘ladi; kutishlar 0, 10, 30 va yig‘indi 40 ga kamayadi.",
    markov: "Masalan, bugun havo quyoshli bo‘lsa va <span class=\"math\">P = [[0.7,0.3],[0.4,0.6]]</span> bo‘lsa, ertangi taqsimot <span class=\"math\">[1,0]P = [0.7,0.3]</span>. Indingi taqsimot esa <span class=\"math\">[1,0]P<sup>2</sup></span> orqali topiladi.",
    route: "Masalan, 1-shahardan 2, 3, 4 shaharlarga masofalar 10, 8, 15 bo‘lsa, eng yaqin qo‘shni usuli 3-shaharni tanlaydi. Keyin 3 dan hali borilmagan eng yaqin shahar tanlanadi va sikl oxirida 1-shaharga qaytiladi.",
    queue: "Masalan, mijozlar o‘rtacha λ = 6 kishi/soat tezlikda kelsa va xizmat μ = 10 kishi/soat bo‘lsa, bandlik ρ = λ/μ = 0.6. ρ < 1 bo‘lsa tizim barqaror, ρ 1 ga yaqinlashsa navbat tez kattalashadi.",
    general: "Masalan, cheklangan vaqt, mablag‘ yoki transport quvvati bor vaziyatda xᵢ qaror o‘zgaruvchilari belgilanadi. Keyin F(x) maqsad funksiyasi tuziladi va cheklovlar bajarilgan holda eng yaxshi qiymat topiladi."
  };

  return `
    <p>${specifics[topic] || specifics.general}</p>
    <p><strong>Misol:</strong> ${examples[topic] || examples.general}</p>
    <p>Nazariy masalani qo‘yishda birinchi qadam real vaziyatdagi boshqariladigan kattaliklarni ajratishdir. Ular qaror o‘zgaruvchilari deb ataladi. Keyin mavjud resurslar, talablar, texnologik imkoniyatlar yoki ehtimollik shartlari cheklovlar ko‘rinishida yoziladi. Maqsad funksiyasi esa masalaning nimani optimallashtirishini bildiradi: foydani maksimum qilish, xarajatni minimum qilish, kutish vaqtini kamaytirish, xavfni pasaytirish yoki yutuqni oshirish. Model to‘g‘ri tuzilsa, yechim faqat hisob-kitob emas, balki qarorni asoslash vositasiga aylanadi.</p>
    <p>Yechish jarayonida masalaning turiga qarab mos usul tanlanadi. Chiziqli dasturlashda grafik yoki simpleks usul, transport masalasida shimoliy-g‘arbiy burchak, minimal xarajatlar va potensiallar usuli, o‘yinlar nazariyasida minimaks va aralash strategiyalar, Markov jarayonlarida matritsali ehtimolliklar, navbat masalalarida esa kutish va xizmat ko‘rsatish ko‘rsatkichlari qo‘llanadi. Har bir usulning umumiy mantiqi bir xil: avval ruxsat etilgan yechim topiladi, keyin optimal shartlar tekshiriladi, agar shart bajarilmasa yechim bosqichma-bosqich yaxshilanadi.</p>
    <p>Amaliy talqinda natija faqat sonli qiymat bilan cheklanmaydi. Optimal yechim qaysi resursdan qancha foydalanish, qaysi yo‘nalishga qancha yuk yuborish, qaysi strategiyani qanday ehtimol bilan tanlash yoki ishlarni qanday tartiblash kerakligini ko‘rsatadi. Shu sababli javobda modelning qo‘yilishi, formulalar, yechim algoritmi va iqtisodiy mazmun birgalikda berilishi kerak. Yakunda topilgan qiymat cheklovlarni qanoatlantirishi va tanlangan maqsad bo‘yicha boshqa ruxsat etilgan variantlardan yomon bo‘lmasligi isbotlanadi.</p>
    <p>Javobni daftarda yoki imtihonda rasmiylashtirishda tartib muhim: avval qisqa ta’rif, keyin matematik belgilashlar, undan so‘ng algoritm bosqichlari va oxirida natijaning ma’nosi yoziladi. Agar mavzu jadval, matritsa yoki grafik bilan bog‘liq bo‘lsa, asosiy shartlar alohida ko‘rsatiladi va formuladagi har bir belgi izohlanadi. Bunday yondashuv javobni tushunarli qiladi hamda nazariy bilim bilan amaliy qo‘llash orasidagi bog‘lanishni aniq ko‘rsatadi.</p>
    <p>Xulosa qilib aytganda, bu mavzu jarayonlarni optimal boshqarish fanining asosiy g‘oyasini ochadi: murakkab qarorni matematik modelga aylantirish, modelni qat’iy usul bilan yechish va natijani real jarayon mazmunida izohlash. Nazariy savolda ta’rif, model elementlari, yechish bosqichlari, qo‘llanish sohasi va yakuniy xulosa ko‘rsatilsa, javob to‘liq hisoblanadi.</p>
  `;
}

function practiceAnswer(question, body = []) {
  const current = state.questions.find(item => item.question === question && item.body === body);
  if (current && window.EXACT_SOLUTIONS && window.EXACT_SOLUTIONS[current.id]) {
    return window.EXACT_SOLUTIONS[current.id];
  }

  const topic = topicFor(question);
  const methods = {
    director: `
      <ol>
        <li>Berilgan xizmat vaqtlari T(i) ni jadvaldan ketma-ket yozib oling.</li>
        <li>Joriy tartibda kutish vaqtlarini toping: birinchi ish uchun 0, keyingilari uchun undan oldingi xizmat vaqtlari yig‘indisi olinadi.</li>
        <li>Joriy jami kutish vaqti barcha kutishlar yig‘indisiga teng.</li>
        <li>Optimal tartib uchun xizmat vaqtlarini kichikdan kattaga saralang.</li>
        <li>Shu yangi tartibda kutishlar qayta hisoblanadi. Eng kichik jami kutish vaqti optimal natija bo‘ladi.</li>
      </ol>`,
    transport: `
      <ol>
        <li>Avval ta’minotlar yig‘indisi talablar yig‘indisiga tengligini tekshiring. Teng bo‘lmasa nol xarajatli soxta qator yoki ustun qo‘shiladi.</li>
        <li>Shimoliy-g‘arbiy usulda chap yuqori katakdan boshlab min(taklif, talab) miqdorni joylashtiring.</li>
        <li>Kichik elementlar usulida ochiq kataklar ichidan eng kichik xarajat tanlanadi va maksimal mumkin bo‘lgan miqdor qo‘yiladi.</li>
        <li>Har ikki boshlang‘ich reja uchun umumiy xarajat Z = sum(cij xij) orqali hisoblanadi.</li>
        <li>Optimalni tekshirish kerak bo‘lsa potensiallar usuli bilan delta baholar hisoblanadi.</li>
      </ol>`,
    markov: `
      <ol>
        <li>O‘tish matritsasi P ning har bir satri yig‘indisi 1 ga tengligini tekshiring.</li>
        <li>P² ni topish uchun P matritsani o‘ziga ko‘paytiring: P² = P · P.</li>
        <li>Agar boshlang‘ich ehtimollik vektori berilgan bo‘lsa, bir qadamdan keyin p(1) = p(0)P, ikki qadamdan keyin p(2) = p(0)P² bo‘ladi.</li>
        <li>Natijadagi har bir element mos holatga tushish ehtimolini bildiradi.</li>
      </ol>`,
    game: `
      <ol>
        <li>Sof strategiya uchun har bir qator minimumini va har bir ustun maksimumini toping.</li>
        <li>Quyi baho maximin: qator minimumlari ichidagi eng katta qiymat.</li>
        <li>Yuqori baho minimax: ustun maksimumlari ichidagi eng kichik qiymat.</li>
        <li>Agar maximin = minimax bo‘lsa, egar nuqta mavjud va o‘yin bahosi shu qiymatga teng.</li>
        <li>2x2 aralash strategiyada ehtimollar raqibning sof strategiyalaridan kutiladigan yutuqlarni tenglashtirish orqali topiladi.</li>
      </ol>`,
    lpGraph: `
      <ol>
        <li>Cheklov tengsizliklarini tenglama qilib koordinata tekisligida chizing.</li>
        <li>Har bir tengsizlikka mos yarim tekislikni belgilang va umumiy kesishma sohani ajrating.</li>
        <li>Ruxsat etilgan sohaning burchak nuqtalarini toping.</li>
        <li>Har bir burchak nuqtani maqsad funksiyasiga qo‘yib qiymatlarni solishtiring.</li>
        <li>Maksimum yoki minimum qiymat bergan nuqta optimal yechim bo‘ladi.</li>
      </ol>`,
    integer: `
      <ol>
        <li>Avval cheklovlar bo‘yicha ruxsat etilgan sohani chizing yoki algebraik chegaralarni aniqlang.</li>
        <li>Shu soha ichida yotgan butun koordinatali nuqtalarni ajrating.</li>
        <li>Har bir butun nuqta maqsad funksiyasiga qo‘yiladi.</li>
        <li>Eng yaxshi qiymat bergan butun nuqta masalaning optimal butun sonli yechimi bo‘ladi.</li>
      </ol>`,
    simplex: `
      <ol>
        <li>Masalani kanonik ko‘rinishga keltiring va qo‘shimcha o‘zgaruvchilar kiriting.</li>
        <li>Boshlang‘ich simpleks jadvalini tuzing.</li>
        <li>Maqsad satridan kiruvchi ustunni, ozod hadlar nisbatidan chiquvchi satrni tanlang.</li>
        <li>Pivot element bo‘yicha jadvalni yangilang.</li>
        <li>Optimal shart bajarilganda bazis o‘zgaruvchilar qiymati javobni beradi.</li>
      </ol>`,
    route: `
      <ol>
        <li>Masofalar yoki xarajatlar matritsasidan boshlang‘ich tugunni tanlang.</li>
        <li>Eng yaqin qo‘shni usulida hali tanlanmagan eng kichik masofali tugunga o‘ting.</li>
        <li>Barcha tugunlar tanlangach, boshlang‘ich tugunga qaytish xarajatini qo‘shing.</li>
        <li>Topilgan marshrut uzunligi barcha tanlangan qirralar yig‘indisi bilan hisoblanadi.</li>
        <li>Agar bir nechta boshlang‘ich nuqta tekshirilsa, eng kichik umumiy uzunlikli marshrut tanlanadi.</li>
      </ol>`
  };
  const selected = methods[topic] || methods.transport;
  const original = body.length ? `<div class="note"><strong>Word fayldagi izoh:</strong> ${escapeHtml(body.join(" "))}</div>` : "";
  return `
    ${original}
    <p>Bu amaliy savolda asosiy maqsad berilgan jadval, matritsa yoki grafik shartdan foydalanib algoritmni ketma-ket qo‘llashdir. Quyidagi tartib javobni rasmiylashtirish uchun yetarli asos beradi; rasmda berilgan sonlar shu formulalarga qo‘yiladi.</p>
    ${selected}
    <p>Hisoblash tugagach, javobni albatta tekshirish kerak: topilgan reja barcha cheklovlarni qanoatlantirishi, ehtimolliklar yig‘indisi 1 bo‘lishi, transport rejasida talab va takliflar yopilishi, o‘yin masalasida esa quyi va yuqori baholar to‘g‘ri solishtirilishi lozim. Yakuniy satrda optimal qiymat, tanlangan reja yoki strategiya aniq yoziladi.</p>
  `;
}

function answerHtml(q) {
  return isTheory(q) ? theoryAnswer(q.question) : practiceAnswer(q.question, q.body);
}

function renderAnswer(q) {
  const theory = isTheory(q);
  const answer = answerHtml(q);
  const plainWords = answer.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  els.panel.innerHTML = `
    <article>
      <header class="answer-head">
        <span class="badge">${theory ? "Nazariy savol" : "Amaliy masala"}</span>
        <h2>${escapeHtml(q.question)}</h2>
        <div class="meta">
          <span class="pill">${q.id.toUpperCase()}</span>
          <span class="pill">${plainWords} so‘zli javob</span>
          ${q.images.length ? `<span class="pill">${q.images.length} ta rasm</span>` : ""}
          ${q.tables.length ? `<span class="pill">${q.tables.length} ta jadval</span>` : ""}
        </div>
      </header>
      ${q.images.length ? `
        <section class="section">
          <h3>Asl shart rasmi</h3>
          <div class="images">${q.images.map(src => `<img src="${escapeHtml(src)}" alt="Savol sharti rasmi">`).join("")}</div>
        </section>
      ` : ""}
      ${q.tables.length ? `
        <section class="section">
          <h3>Jadval</h3>
          ${q.tables.map(table => `<table class="data-table">${table.map(row => `<tr>${row.map(cell => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}</table>`).join("")}
        </section>
      ` : ""}
      <section class="section answer-text">
        <h3>Yechim</h3>
        ${answer}
      </section>
    </article>
  `;
}

els.input.addEventListener("input", event => {
  state.query = event.target.value;
  applyFilters();
});

els.form.addEventListener("submit", event => {
  event.preventDefault();
  if (state.filtered[0]) selectQuestion(state.filtered[0].id, { scrollToAnswer: true });
});

els.suggestions.addEventListener("click", event => {
  const button = event.target.closest("[data-id]");
  if (button) selectQuestion(button.dataset.id, { scrollToAnswer: true });
});

els.results.addEventListener("click", event => {
  const button = event.target.closest("[data-id]");
  if (button) selectQuestion(button.dataset.id, { scrollToAnswer: true });
});

els.filters.forEach(button => {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter;
    els.filters.forEach(item => item.classList.toggle("active", item === button));
    applyFilters();
  });
});

document.addEventListener("click", event => {
  if (!event.target.closest(".search")) els.suggestions.classList.remove("open");
});

function boot(data) {
    state.questions = data;
    state.filtered = data;
    renderStats();
    applyFilters();
    selectQuestion(data[0]?.id);
}

if (typeof window !== "undefined" && Array.isArray(window.QUESTIONS)) {
  boot(window.QUESTIONS);
} else {
  fetch("questions.json")
    .then(res => res.json())
    .then(boot)
    .catch(error => {
    els.panel.innerHTML = `<div class="note">Savollar bazasi yuklanmadi: ${escapeHtml(error.message)}</div>`;
    });
}
