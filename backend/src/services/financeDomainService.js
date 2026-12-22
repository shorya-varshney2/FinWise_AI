export const FINANCE_DOMAIN_CLASSIFICATION = Object.freeze({
  ALLOWED_FINANCE: 'ALLOWED_FINANCE',
  REJECTED_NON_FINANCE: 'REJECTED_NON_FINANCE',
  NEEDS_CLARIFICATION: 'NEEDS_CLARIFICATION',
});

export const FINANCE_QUERY_REJECTION =
  'I can only assist you with finance-related queries. Please ask me something related to financial planning, budgeting, savings or financial goals.';

export const FINANCE_QUERY_CLARIFICATION =
  'Could you clarify what financial question you would like help with?';

const FINANCIAL_CONCEPT_PATTERN =
  /\b(finance|financial|money management|money|budget(?:s|ing)?|income|expenses?|spending|salary|paycheck|savings?|save money|saving money|financial goals?|investments?|investing|sip|emi|loans?|debt|credit cards?|tax(?:es| planning)?|insurance|retirement|pension|cash.?flow|bank(?:ing)?|transactions?|mutual funds?|fixed deposits?|recurring deposits?|stocks?|portfolio|inflation|interest rate|mortgage|rupees?|inr|cibil|net worth|emergency funds?|compound interest|down payment|financial literacy|monthly contribution|expense reduction|investment returns?|return on investment|savings goal|financial calculation|fd|rd)\b|₹|\$\s?\d/iu;
const HINGLISH_FINANCE_PATTERN =
  /\b(paise?|rupaye?|bachat|bachao|kharch(?:e|a)?|kamai|tankhwa|pagar|nivesh|karz|udhaar|byaj|bima|lakshya|kisht|jama|bajet|bachana|bachane|bachau|bachao|munafa|ghata)\b/i;
const HINDI_FINANCE_PATTERN =
  /पैस[ेा]|रुपय[ेा]|बचत|बचाऊँ|बचाने|खर्च|आय|वेतन|तनख्वाह|निवेश|कर्ज|ऋण|ब्याज|बीमा|लक्ष्य|बजट|किश्त|ईएमआई|एसआईपी|बैंक|टैक्स|वित्त|कमाई|जमा|म्यूचुअल फंड|एफडी|आरडी|चक्रवृद्धि ब्याज|आपातकालीन निधि/u;
const FINANCIAL_COST_PLANNING_PATTERN =
  /\b(?:estimate|calculate|reduce|manage)\b.{0,40}\b(?:costs?|price|expenses?|budget)\b.{0,35}\b(?:trip|travel|vacation|education|stud(?:y|ying) abroad|college|wedding|shopping|purchase|rent|medical|gym membership)\b|\bhow much\b.{0,50}\b(?:trip|travel|vacation|education|stud(?:y|ying) abroad|college|wedding|shopping|purchase|rent|medical|gym membership)\b.{0,25}\bcost\b|\b(?:trip|travel|vacation|education|stud(?:y|ying) abroad|college|wedding|shopping|purchase|rent|medical|gym membership)\b.{0,25}\bcost\b.{0,40}\b(?:budget|plan|save|afford|expense|money|₹|rupee)\b|\b(?:how can i afford|can i afford|afford)\b.{0,35}\b(?:trip|travel|vacation|education|stud(?:y|ying) abroad|college|wedding|shopping|purchase|rent|medical|gym membership)\b/i;
const FINANCIAL_SAVING_INTENT_PATTERN =
  /\b(?:save|saving)\b.{0,40}\b(?:money|monthly|each month|for|toward|towards|goal|amount|₹|\d)\b|\b(?:set aside|put aside)\b.{0,40}\b(?:monthly|each month|money|₹|\d)\b/i;
const NON_FINANCE_REQUEST_PATTERN =
  /\b(?:tell me|give me|make up|write|compose|create|generate)\b.{0,35}\b(?:a joke|jokes|poem|story|song|recipe|movie|clothes|outfit|itinerary|travel plan)\b|\b(?:tell|share)\s+(?:me\s+)?(?:a\s+)?joke\b|\b(?:write|create|build|make|code|program)\b.{0,55}\b(?:code|program|script|application|app|python|java|javascript|typescript|c\+\+|c#|ruby|programming)\b|\b(?:python|java|javascript|typescript|c\+\+|c#|ruby)\s+(?:program|code|script|inheritance)\b|\b(?:explain|teach me|what is)\b.{0,40}\b(?:photosynthesis|machine learning|java|python|programming|coding|cricket|movie)\b|\b(?:which|what)\s+(?:tourist\s+)?places?\b.{0,35}\b(?:visit|travel|see|go)\b|\b(?:suggest|recommend)\b.{0,30}\b(?:clothes|outfits?|movies?|films?|songs?|tourist places?)\b|\b(?:who won|score of|latest result for)\b.{0,35}\b(?:cricket|football|match|game)\b|\b(?:how to run|let'?s go on a trip|trip pe kaise jau|java ka program|mujhe joke sunao|suggest some clothes)\b|मुझे.{0,20}चुटकुला सुनाओ|चुटकुला सुनाओ|घूमने की जगह|कौन सी जगह.{0,20}घूम|फिल्म सुझाओ|रेसिपी बताओ|कार्यक्रम लिखो|जावा का प्रोग्राम|क्रिकेट मैच|फोटोसिंथेसिस/iu;
const EXPLICIT_NON_FINANCE_CONTENT_PATTERN =
  /```|^\s*(?:public\s+static\s+void\s+main|import\s+(?:java|python)|def\s+\w+\s*\(|function\s+\w+\s*\(|class\s+\w+\s*[:{])|(?:here(?:'s| is) (?:a|your) (?:funny )?joke|knock knock|here(?:'s| is) (?:a|your) (?:java|python|javascript)\s+(?:program|script|code)\b)|\b(?:itinerary|tourist attractions?|places to visit|recipe for|preheat the oven|ingredients:)\b|\b(?:java|python|machine learning|photosynthesis)\b.{0,50}\b(?:programming language|object-oriented|inheritance|is the process|uses algorithms)\b|\bthe capital of\b/imu;
const FINANCIAL_FOLLOW_UP_PATTERN =
  /\b(?:what if|how much|how long|how many|what about|what next|and then|then what|per month|monthly|will it take|on track|should i|can i|do i|that|this|it)\b|(?:aur kya|kya karu|kya kar sakta hoon|ab kya|aur batao|aur agar|kitna|kitne|kab tak|phir|toh|mahine|mahina|uske baad|iske liye)|(?:कितना|कितने|कब तक|और अगर|फिर|इसके बाद|इसके लिए)/iu;
const AMBIGUOUS_FINANCE_CUE_PATTERN =
  /\b(?:cost|costs|price|expensive|cheap|afford|worth|how much|how long|what if|should i|is it enough|can i manage|can you help me|can you help)\b|(?:kitna|kitne|kharcha|mehenga|sasta|कितना|कितने|खर्चा|महंगा|सस्ता)/iu;

function normalize(text) {
  return text.normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').toLocaleLowerCase('en-IN').trim();
}

function hasFinancialSignal(text) {
  return FINANCIAL_CONCEPT_PATTERN.test(text) ||
    HINGLISH_FINANCE_PATTERN.test(text) ||
    HINDI_FINANCE_PATTERN.test(text) ||
    FINANCIAL_COST_PLANNING_PATTERN.test(text) ||
    FINANCIAL_SAVING_INTENT_PATTERN.test(text);
}

function hasUnrelatedRequest(text) {
  return NON_FINANCE_REQUEST_PATTERN.test(text);
}

function hasFinancialContext(history) {
  for (const entry of [...history].reverse()) {
    if (entry?.role !== 'user' || typeof entry.content !== 'string') continue;

    const classification = classifyFinanceDomain(entry.content);
    if (classification === FINANCE_DOMAIN_CLASSIFICATION.ALLOWED_FINANCE) {
      return true;
    }
    if (classification === FINANCE_DOMAIN_CLASSIFICATION.REJECTED_NON_FINANCE) {
      return false;
    }
  }
  return false;
}

export function classifyFinanceDomain(message, history = []) {
  if (typeof message !== 'string' || !message.trim()) {
    return FINANCE_DOMAIN_CLASSIFICATION.NEEDS_CLARIFICATION;
  }

  const normalizedMessage = normalize(message);
  if (hasUnrelatedRequest(normalizedMessage)) {
    return FINANCE_DOMAIN_CLASSIFICATION.REJECTED_NON_FINANCE;
  }

  if (hasFinancialSignal(normalizedMessage)) {
    return FINANCE_DOMAIN_CLASSIFICATION.ALLOWED_FINANCE;
  }

  if (
    FINANCIAL_FOLLOW_UP_PATTERN.test(normalizedMessage) &&
    hasFinancialContext(history)
  ) {
    return FINANCE_DOMAIN_CLASSIFICATION.ALLOWED_FINANCE;
  }

  if (AMBIGUOUS_FINANCE_CUE_PATTERN.test(normalizedMessage)) {
    return FINANCE_DOMAIN_CLASSIFICATION.NEEDS_CLARIFICATION;
  }

  return FINANCE_DOMAIN_CLASSIFICATION.REJECTED_NON_FINANCE;
}

export async function runFinanceScopedGeneration(message, history, generate) {
  const classification = classifyFinanceDomain(message, history);
  if (classification !== FINANCE_DOMAIN_CLASSIFICATION.ALLOWED_FINANCE) {
    return {
      ok: false,
      status: 400,
      message:
        classification === FINANCE_DOMAIN_CLASSIFICATION.NEEDS_CLARIFICATION
          ? FINANCE_QUERY_CLARIFICATION
          : FINANCE_QUERY_REJECTION,
    };
  }
  return generate();
}

export function isFinanceScopedResponse(
  response,
  userMessage = '',
  history = [],
) {
  if (typeof response !== 'string' || !response.trim()) return false;
  const normalizedResponse = normalize(response);
  if (EXPLICIT_NON_FINANCE_CONTENT_PATTERN.test(normalizedResponse)) {
    return false;
  }
  return hasFinancialSignal(normalizedResponse) ||
    /\b(?:set aside|save regularly|savings rate|monthly surplus|financial health|spending pattern|investment risk|interest earned|loan repayment)\b/i.test(normalizedResponse) ||
    classifyFinanceDomain(userMessage, history) ===
      FINANCE_DOMAIN_CLASSIFICATION.ALLOWED_FINANCE;
}
