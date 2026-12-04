export type Language = "en" | "ne";
export type Localized = Record<Language, string>;
export const text = (en: string, ne: string): Localized => ({ en, ne });
export type Service = {
  id: string;
  title: Localized;
  category: "identity" | "travel" | "tax";
  description: Localized;
  office: Localized;
  keywords: string[];
  steps: Localized[];
  checklist: Localized[];
  source: { title: string; url: string };
  portal: string;
  reviewedAt: string;
};
// Editorial preparation guides; fees, eligibility and live status are intentionally absent.
export const services: Service[] = [
  {
    id: "passport",
    category: "travel",
    title: text("e-Passport application", "विद्युतीय राहदानी आवेदन"),
    description: text(
      "Find the official application and prepare for your enrollment appointment.",
      "आधिकारिक आवेदन खोज्नुहोस् र दर्ता भेटघाटको तयारी गर्नुहोस्।",
    ),
    office: text("Department of Passports", "राहदानी विभाग"),
    keywords: [
      "passport",
      "epassport",
      "e-passport",
      "renewal",
      "travel",
      "राहदानी",
      "पासपोर्ट",
      "नवीकरण",
    ],
    steps: [
      text(
        "Open the official e-Passport portal and choose your application type.",
        "आधिकारिक राहदानी पोर्टलमा आवेदनको प्रकार छान्नुहोस्।",
      ),
      text(
        "Complete pre-enrollment and choose an available appointment.",
        "अग्रिम दर्ता फाराम भरी उपलब्ध भेटघाट छान्नुहोस्।",
      ),
      text(
        "Review your details and keep the generated application PDF.",
        "विवरण रुजु गरी आवेदनको PDF सुरक्षित राख्नुहोस्।",
      ),
      text(
        "Attend the selected enrollment center with the required documents.",
        "आवश्यक कागजातसहित छानिएको दर्ता केन्द्रमा जानुहोस्।",
      ),
    ],
    checklist: [
      text(
        "Read the official document requirements for my application type",
        "मेरो आवेदनका लागि आधिकारिक कागजात सूची पढेँ",
      ),
      text(
        "Check my details against my original documents",
        "सक्कल कागजातसँग आफ्नो विवरण रुजु गरेँ",
      ),
      text(
        "Save my application PDF and appointment details",
        "आवेदन PDF र भेटघाट विवरण सुरक्षित राखेँ",
      ),
      text(
        "Confirm current fees and the enrollment location",
        "हालको शुल्क र दर्ता स्थान पुष्टि गरेँ",
      ),
    ],
    source: {
      title: "Department of Passports · Application instructions",
      url: "https://nepalpassport.gov.np/process/-6",
    },
    portal: "https://online.nepalpassport.gov.np/",
    reviewedAt: "2026-12-04",
  },
  {
    id: "national-id",
    category: "identity",
    title: text("National identity card", "राष्ट्रिय परिचयपत्र"),
    description: text(
      "Start online pre-enrollment and plan your biometric appointment.",
      "अग्रिम दर्ता र बायोमेट्रिक भेटघाटको तयारी गर्नुहोस्।",
    ),
    office: text(
      "National ID & Civil Registration",
      "राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभाग",
    ),
    keywords: [
      "national",
      "identity",
      "nid",
      "card",
      "biometric",
      "परिचयपत्र",
      "राष्ट्रिय",
      "बायोमेट्रिक",
    ],
    steps: [
      text(
        "Open the official National ID pre-enrollment system.",
        "आधिकारिक राष्ट्रिय परिचयपत्र अग्रिम दर्ता प्रणाली खोल्नुहोस्।",
      ),
      text(
        "Use the individual login to enter your demographic information.",
        "व्यक्तिगत लगइनबाट आफ्नो विवरण भर्नुहोस्।",
      ),
      text(
        "Book an appointment for biometric capture in the official system.",
        "आधिकारिक प्रणालीमा बायोमेट्रिकका लागि भेटघाट लिनुहोस्।",
      ),
      text(
        "Confirm required documents with your enrollment office before visiting.",
        "जानुअघि दर्ता कार्यालयसँग आवश्यक कागजात पुष्टि गर्नुहोस्।",
      ),
    ],
    checklist: [
      text(
        "Review the official pre-enrollment instructions",
        "आधिकारिक अग्रिम दर्ता निर्देशन पढेँ",
      ),
      text(
        "Check my demographic details for accuracy",
        "आफ्नो व्यक्तिगत विवरण रुजु गरेँ",
      ),
      text("Keep my appointment confirmation", "भेटघाट पुष्टि सुरक्षित राखेँ"),
      text(
        "Confirm documents and location with the enrollment office",
        "दर्ता कार्यालयसँग कागजात र स्थान पुष्टि गरेँ",
      ),
    ],
    source: {
      title: "DONIDCR · NID Pre-Enrollment System",
      url: "https://enrollment.donidcr.gov.np/PreEnrollment/",
    },
    portal: "https://enrollment.donidcr.gov.np/PreEnrollment/",
    reviewedAt: "2026-12-04",
  },
  {
    id: "pan",
    category: "tax",
    title: text("PAN & taxpayer services", "प्यान तथा करदाता सेवा"),
    description: text(
      "Find the taxpayer portal and prepare for your tax-service enquiry.",
      "करदाता पोर्टल खोज्नुहोस् र कर सेवाको तयारी गर्नुहोस्।",
    ),
    office: text("Inland Revenue Department", "आन्तरिक राजस्व विभाग"),
    keywords: [
      "pan",
      "tax",
      "taxpayer",
      "revenue",
      "registration",
      "प्यान",
      "कर",
      "राजस्व",
      "करदाता",
    ],
    steps: [
      text(
        "Visit the Inland Revenue Department website for current service information.",
        "हालको सेवा जानकारीका लागि आन्तरिक राजस्व विभागको वेबसाइट हेर्नुहोस्।",
      ),
      text(
        "Follow its Taxpayer Portal link and select the relevant service.",
        "करदाता पोर्टलको लिंकबाट सम्बन्धित सेवा छान्नुहोस्।",
      ),
      text(
        "Read the instructions for your individual or business situation.",
        "व्यक्तिगत वा व्यावसायिक अवस्थाअनुसार निर्देशन पढ्नुहोस्।",
      ),
      text(
        "Confirm verification and document requirements with the relevant tax office.",
        "सम्बन्धित कर कार्यालयसँग प्रमाणीकरण र कागजातका आवश्यकता पुष्टि गर्नुहोस्।",
      ),
    ],
    checklist: [
      text(
        "Identify the tax service I need",
        "मलाई चाहिने कर सेवा पहिचान गरेँ",
      ),
      text(
        "Read current instructions on the IRD website",
        "राजस्व विभागको हालको निर्देशन पढेँ",
      ),
      text(
        "Confirm required information with the tax office",
        "कर कार्यालयसँग आवश्यक विवरण पुष्टि गरेँ",
      ),
      text(
        "Keep any reference provided by the official portal",
        "आधिकारिक पोर्टलले दिएको सन्दर्भ सुरक्षित राखेँ",
      ),
    ],
    source: {
      title: "Inland Revenue Department · Online services",
      url: "https://ird.gov.np/",
    },
    portal: "https://ird.gov.np/",
    reviewedAt: "2026-12-04",
  },
];
export function searchServices(query: string, category = "all") {
  const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return services.filter(
    (s) =>
      (category === "all" || s.category === category) &&
      terms.every((term) =>
        [
          s.title.en,
          s.title.ne,
          s.description.en,
          s.description.ne,
          ...s.keywords,
        ]
          .join(" ")
          .toLocaleLowerCase()
          .includes(term),
      ),
  );
}
export type AssistantReply = {
  answer: string;
  sources: { title: string; url: string }[];
  serviceIds: string[];
  mode: "guide-retrieval";
};
export function answerQuestion(
  question: string,
  language: Language,
): AssistantReply {
  const q = question.toLocaleLowerCase();
  const matches = services.filter((s) =>
    s.keywords.some((k) =>
      /^[a-z]+$/.test(k)
        ? new RegExp(`\\b${k}\\b`, "i").test(q)
        : q.includes(k),
    ),
  );
  const mode = "guide-retrieval" as const;
  if (!matches.length)
    return {
      answer:
        language === "en"
          ? "I can help you prepare for an e-Passport, National ID, or PAN / taxpayer service. Which one do you need? My answers come from the included guides. I cannot check an application or determine eligibility."
          : "म राहदानी, राष्ट्रिय परिचयपत्र र प्यान / करदाता सेवाको तयारीमा सहयोग गर्न सक्छु। कुन सेवाबारे जान्न चाहनुहुन्छ? म आवेदनको स्थिति वा योग्यता जाँच गर्न सक्दिनँ।",
      sources: [],
      serviceIds: [],
      mode,
    };
  const special =
    /fee|cost|price|charge|time|days|eligib|status|शुल्क|समय|स्थिति|योग्य/.test(
      q,
    );
  return {
    answer: matches
      .map(
        (s) =>
          `${s.title[language]}\n${
            special
              ? language === "en"
                ? "This guide does not contain verified fees, processing times, eligibility decisions or live application status. Check the official source for your situation."
                : "यस गाइडमा प्रमाणित शुल्क, समय, योग्यता निर्णय वा प्रत्यक्ष आवेदन स्थिति छैन। आफ्नो अवस्थाका लागि आधिकारिक स्रोत हेर्नुहोस्।"
              : s.steps
                  .map((step, i) => `${i + 1}. ${step[language]}`)
                  .join("\n")
          }`,
      )
      .join("\n\n"),
    sources: matches.map((s) => s.source),
    serviceIds: matches.map((s) => s.id),
    mode,
  };
}
