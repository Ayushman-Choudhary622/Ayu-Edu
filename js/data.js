// AyuEdu Default Seed Data & Local/Cloud Storage Engine
const DEFAULT_DB = {
  settings: {
    appName: "AyuEdu",
    tagline: "Class 10 Board Exam Companion",
    testSeriesTitle: "Class 10 Board Probable Test Series",
    testSeriesOldPrice: 100,
    testSeriesPrice: 21,
    upiId: "ayuedu@upi",
    qrImage: "", // Base64 or URL editable from Admin
    bannerImage: "",
    geminiApiKey: "", // Paste free Google AI Studio key in Admin Panel
    dailyAiLimit: 25,
    routineText: "Smart AI-powered Board Exam Routine Planner is launching soon! Stay tuned.",
    regFormFields: [
      { id: "fullName", label: "Student Full Name", type: "text", required: true },
      { id: "phone", label: "WhatsApp / Phone Number", type: "tel", required: true },
      { id: "school", label: "School Name", type: "text", required: false }
    ]
  },
  users: [
    {
      id: "admin-1",
      name: "AyuEdu Admin",
      email: "admin@ayuedu.com",
      phone: "9999999999",
      password: "admin123",
      role: "admin",
      status: "active",
      avatar: "",
      testSeriesStatus: "approved",
      aiUsageDate: "",
      aiUsageCount: 0,
      progress: {},
      improvementBook: []
    },
    {
      id: "stu-1",
      name: "Demo Student",
      email: "student@ayuedu.com",
      phone: "9876543210",
      password: "student123",
      role: "student",
      status: "active",
      avatar: "",
      testSeriesStatus: "none", // none | pending | approved | rejected
      aiUsageDate: "",
      aiUsageCount: 0,
      progress: {},
      improvementBook: []
    }
  ],
  subjects: [
    { id: "Maths", name: "Mathematics", emoji: "📐", chapters: ["Real Numbers", "Polynomials", "Quadratic Equations", "Trigonometry"] },
    { id: "Science", name: "Science", emoji: "🔬", chapters: ["Chemical Reactions", "Life Processes", "Light - Reflection & Refraction", "Electricity"] },
    { id: "SST", name: "Social Science", emoji: "🌍", chapters: ["Rise of Nationalism in Europe", "Resources and Development", "Power Sharing", "Development"] },
    { id: "English", name: "English", emoji: "📚", chapters: ["A Letter to God", "Nelson Mandela", "Triumph of Surgery", "Grammar & Writing"] },
    { id: "Sanskrit", name: "Sanskrit", emoji: "🕉️", chapters: ["Shuchiparyavaranam", "Buddhirbalavati Sada", "Sandhi & Samasa"] },
    { id: "AI", name: "Artificial Intelligence", emoji: "🤖", chapters: ["Intro to AI", "AI Project Cycle", "Natural Language Processing", "Evaluation"] }
  ],
  questions: [
    {
      id: "q1", subject: "Maths", chapter: "Real Numbers", year: 2024, type: "MCQ", difficulty: "Easy",
      question: "The HCF of 96 and 404 by prime factorisation method is:",
      options: ["2", "4", "8", "12"], answer: "4",
      explanation: "96 = 2^5 × 3 and 404 = 2^2 × 101. Therefore, HCF = 2^2 = 4.", image: ""
    },
    {
      id: "q2", subject: "Maths", chapter: "Real Numbers", year: 2023, type: "Subjective", difficulty: "Medium",
      question: "Prove that √5 is an irrational number. (3 Marks)",
      options: [], answer: "Assume √5 = a/b where a, b are coprime integers (b ≠ 0). Squaring gives 5b² = a², so 5 divides a. Let a = 5c, then 5b² = 25c² => b² = 5c², so 5 divides b. This contradicts that a and b are coprime. Hence √5 is irrational.",
      explanation: "Standard proof by contradiction.", image: ""
    },
    {
      id: "q3", subject: "Maths", chapter: "Quadratic Equations", year: 2022, type: "MCQ", difficulty: "Medium",
      question: "If the discriminant of 2x² - 4x + k = 0 is zero, then the value of k is:",
      options: ["1", "2", "4", "8"], answer: "2",
      explanation: "D = b² - 4ac = (-4)² - 4(2)(k) = 16 - 8k = 0 => k = 2.", image: ""
    },
    {
      id: "q4", subject: "Science", chapter: "Electricity", year: 2024, type: "MCQ", difficulty: "Easy",
      question: "The SI unit of electrical resistivity is:",
      options: ["Ohm", "Ohm-metre", "Volt/Ampere", "Watt"], answer: "Ohm-metre",
      explanation: "R = ρ(L/A) => ρ = R·A/L = Ω·m²/m = Ω·m.", image: ""
    },
    {
      id: "q5", subject: "Science", chapter: "Electricity", year: 2020, type: "Subjective", difficulty: "Hard",
      question: "State Ohm's Law. Draw a labelled circuit diagram to verify it in the laboratory. (3 Marks)",
      options: [], answer: "At constant temperature, the current (I) flowing through a conductor is directly proportional to the potential difference (V) across its ends (V = IR). Circuit includes battery, key, rheostat, ammeter in series, resistor, and voltmeter in parallel.",
      explanation: "Include V-I straight line graph passing through origin for full marks.", image: ""
    },
    {
      id: "q6", subject: "Science", chapter: "Chemical Reactions", year: 2019, type: "MCQ", difficulty: "Easy",
      question: "Which gas is evolved when dilute HCl is added to zinc granules?",
      options: ["Oxygen", "Hydrogen", "Chlorine", "Carbon dioxide"], answer: "Hydrogen",
      explanation: "Zn + 2HCl -> ZnCl2 + H2(g).", image: ""
    },
    {
      id: "q7", subject: "SST", chapter: "Rise of Nationalism in Europe", year: 2023, type: "MCQ", difficulty: "Medium",
      question: "Who hosted the Congress of Vienna in 1815?",
      options: ["Giuseppe Mazzini", "Duke Metternich", "Otto von Bismarck", "Napoleon"], answer: "Duke Metternich",
      explanation: "Austrian Chancellor Duke Metternich hosted the Treaty/Congress of Vienna.", image: ""
    },
    {
      id: "q8", subject: "English", chapter: "A Letter to God", year: 2022, type: "Subjective", difficulty: "Easy",
      question: "Why did Lencho call the post office employees a 'bunch of crooks'? (2 Marks)",
      options: [], answer: "Lencho had asked God for 100 pesos but received only 70 pesos. He believed God could neither make a mistake nor deny his request, so he assumed the post office staff stole the remaining 30 pesos.",
      explanation: "Highlight the irony that the staff actually donated the money.", image: ""
    },
    {
      id: "q9", subject: "Sanskrit", chapter: "Shuchiparyavaranam", year: 2023, type: "MCQ", difficulty: "Easy",
      question: "अत्र जीवितं कीदृशं जातम्?",
      options: ["दुर्वहम्", "सरलम्", "सुखदम्", "मधुरम्"], answer: "दुर्वहम्",
      explanation: "कविः कथयति यत् महानगरेषु जीवितं दुर्वहम् जातम्।", image: ""
    },
    {
      id: "q10", subject: "AI", chapter: "Evaluation", year: 2024, type: "MCQ", difficulty: "Medium",
      question: "Which metric is the harmonic mean of Precision and Recall?",
      options: ["Accuracy", "F1 Score", "Confusion Matrix", "Specificity"], answer: "F1 Score",
      explanation: "F1 Score = 2 × (Precision × Recall) / (Precision + Recall).", image: ""
    }
  ],
  testPapers: [
    {
      id: "paper-1",
      title: "Board Probable Paper 1 (Science + Maths Mix)",
      duration: "90 Mins",
      questions: [
        { q: "If α and β are zeroes of x² - 5x + 6, find α² + β².", ans: "α+β = 5, αβ = 6. α²+β² = (α+β)² - 2αβ = 25 - 12 = 13." },
        { q: "Why does the sky appear dark instead of blue to an astronaut?", ans: "There is no atmosphere in space, so no scattering of sunlight occurs." },
        { q: "Balance: Fe + H2O -> Fe3O4 + H2", ans: "3Fe + 4H2O -> Fe3O4 + 4H2" }
      ]
    },
    {
      id: "paper-2",
      title: "Board Probable Paper 2 (Full Board Booster)",
      duration: "90 Mins",
      questions: [
        { q: "Find the 10th term of the AP: 2, 7, 12, ...", ans: "a = 2, d = 5. a10 = 2 + 9(5) = 47." },
        { q: "What is the role of decomposers in an ecosystem?", ans: "They break down dead organic matter into simpler inorganic substances, recycling nutrients back to soil." },
        { q: "Explain the term 'Horizontal Distribution of Power' in democracy.", ans: "Power is shared among different organs of government (Legislature, Executive, Judiciary) placed at the same level." }
      ]
    }
  ],
  payments: [],
  doubts: [
    {
      id: "d1",
      userId: "stu-1",
      userName: "Demo Student",
      subject: "Maths",
      title: "How to remember sin, cos, tan table easily?",
      body: "I always confuse sin 30 and cos 30 during exams. Any quick trick?",
      image: "",
      createdAt: new Date().toLocaleDateString(),
      upvotes: 4,
      aiReply: "vAyu AI Verified: Write 0, 1, 2, 3, 4 for angles 0°, 30°, 45°, 60°, 90°. Divide each by 4 and take the square root! That gives you sin θ. Reverse the order to get cos θ, and divide sin/cos for tan θ.",
      replies: [
        { id: "r1", userName: "Topper Peer", text: "Just remember sin 30° = 1/2, and cos 60° is also 1/2!", time: "Just now" }
      ]
    }
  ],
  notifications: [
    { id: "n1", target: "all", title: "Welcome to AyuEdu!", body: "Start solving Class 10 PYQs from 2019–2024 and track weak questions in your Improvement Book.", read: false, time: "Today" }
  ]
};

const STORE_KEY = "AYUEDU_DB_V1";

function loadDB() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      localStorage.setItem(STORE_KEY, JSON.stringify(DEFAULT_DB));
      return JSON.parse(JSON.stringify(DEFAULT_DB));
    }
    return JSON.parse(raw);
  } catch (e) {
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
}

function saveDB(db) {
  localStorage.setItem(STORE_KEY, JSON.stringify(db));
}
