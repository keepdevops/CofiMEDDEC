export type Criterion = { id: string; element: string; label: string; question: string }
export type Element = { id: string; name: string; weight: number }

export const ELEMENTS: Element[] = [
  { id: 'metrics', name: 'Metrics', weight: 1 },
  { id: 'buyer', name: 'Economic Buyer', weight: 1 },
  { id: 'criteria', name: 'Decision Criteria', weight: 1 },
  { id: 'process', name: 'Decision Process', weight: 1 },
  { id: 'paper', name: 'Paper Process', weight: 1 },
  { id: 'pain', name: 'Identify Pain', weight: 1 },
  { id: 'champion', name: 'Champion', weight: 1 },
  { id: 'competition', name: 'Competition', weight: 1 }
]

const define = (element: string, rows: [string, string, string][]): Criterion[] =>
  rows.map(([key, label, question]) => ({ id: `${element}.${key}`, element, label, question }))

export const CRITERIA: Criterion[] = [
  ...define('metrics', [
    ['outcome', 'Quantified outcome', 'What measurable business result does the customer expect from buying?'],
    ['baseline', 'Baseline today', 'What is that number today, and how do you know?'],
    ['target', 'Target value', 'What value must the number reach, and by when?'],
    ['confirmed', 'Customer confirmed it', 'Who at the customer has confirmed these numbers, and what did they say?']
  ]),
  ...define('buyer', [
    ['named', 'Named', 'Who is the Economic Buyer, by name and title?'],
    ['budget', 'Controls the budget', 'How do you know this person can release or move the budget?'],
    ['met', 'You have met them', 'When did you last meet the Economic Buyer, and what came out of it?'],
    ['measure', 'Their success measure', 'How will the Economic Buyer judge whether this purchase succeeded?']
  ]),
  ...define('criteria', [
    ['technical', 'Technical criteria', 'What technical requirements will the customer judge you on?'],
    ['business', 'Business criteria', 'What business, financial or vendor requirements will they judge you on?'],
    ['written', 'Written and weighted', 'Are the criteria written down and ranked, and have you seen them?'],
    ['influence', 'You influenced it', 'Which criteria did you shape, and how?']
  ]),
  ...define('process', [
    ['steps', 'Steps and dates', 'What are the remaining steps to a decision, with dates?'],
    ['approvers', 'Approvers', 'Who has to approve, and who can veto?'],
    ['event', 'Compelling event', 'What happens to the customer if they miss their decision date?'],
    ['confirmed', 'Customer confirmed it', 'Who at the customer has confirmed this decision process and its dates, and what did they say?']
  ]),
  ...define('paper', [
    ['steps', 'Steps to signature', 'What happens with legal, security and procurement before signature, with dates?'],
    ['owners', 'Owners and signer', 'Who handles legal, security and procurement, and who signs, by name?'],
    ['lead', 'Lead time', 'How long did their last contract of this size take to sign, and does your close date allow for it?'],
    ['started', 'Paperwork started', 'Which documents, such as a security questionnaire or draft contract, are already in progress?']
  ]),
  ...define('pain', [
    ['specific', 'Specific pain', 'What specific business problem is forcing the customer to act?'],
    ['cost', 'Cost of doing nothing', 'What does it cost them if they change nothing?'],
    ['owner', 'Who feels it', 'Who personally feels this pain, and how senior are they?'],
    ['urgency', 'Urgency', 'Why must this be solved now rather than next year?']
  ]),
  ...define('champion', [
    ['named', 'Named insider', 'Who is the insider pushing this deal for you?'],
    ['influence', 'Has influence', 'Who listens to your Champion, and what have they moved before?'],
    ['win', 'Personal win', 'What does your Champion personally gain if you win?'],
    ['acted', 'Has acted for you', 'What has your Champion done for you when you were not in the room?']
  ]),
  ...define('competition', [
    ['rivals', 'Rivals known', 'Who are you competing with, including building it themselves or doing nothing?'],
    ['strengths', 'Their strengths', 'Why might the customer choose the alternative over you?'],
    ['differentiator', 'Your differentiator', 'What can only you do that the customer says they need?'],
    ['view', 'Champion view', 'How does your Champion rank you against the alternatives, and why?']
  ])
]
