export type MeddicRole = 'gatekeeper' | 'evaluator' | 'champion' | 'economic_buyer' | 'user' | 'other'

export type ColdCharacter = {
  id: string
  name: string
  title: string
  meddicRole: MeddicRole
  personality: string
  /** Fact ids from scenario.facts this person knows. */
  knows: string[]
  opening: string
  canTransferTo: string[]
}

export type ColdScenario = {
  id: string
  title: string
  stub?: boolean
  seller: { company: string; product: string }
  prospectCompany: string
  context: string
  facts: Record<string, string>
  objections: string[]
  characters: ColdCharacter[]
  defaultCharacterId: string
}

export const COLD_SCENARIOS: ColdScenario[] = [
  {
    id: 'swoogo-northstar',
    title: 'Swoogo → Northstar Media Events',
    seller: {
      company: 'Swoogo',
      product:
        'Event management software: registration, duplicate-free sign-ups, printed and mobile/electronic badges, event websites and email campaigns'
    },
    prospectCompany: 'Northstar Media Events',
    context: 'Trade and member events for an association-heavy audience. Spring conference plus fall member summit.',
    facts: {
      attendees: 'Spring conference draws about 1,200 attendees.',
      team: 'Events team is three people.',
      pain: 'Last spring: duplicate registrations and wrong-name badges; team spent the week before the show fixing spreadsheets by hand.',
      board: 'Board judges events on attendance and sponsor renewals.',
      april: 'April conference opens registration in about six weeks — too late to switch platforms for that show.',
      fall: 'Fall member summit is the real opportunity to evaluate a new system.',
      audience: 'Many attendees are older association members who may dislike phone badges.',
      priya: 'Priya runs registration day to day and is a possible champion.',
      marcus: 'Marcus Reyes, VP of Operations, approves the budget; next year budget locks in February.',
      time: 'Dana has about two minutes before a vendor call.'
    },
    objections: [
      'Send me an email',
      'We already have a system',
      'Not in this year\'s budget',
      'Bad timing — registration opens soon',
      'I\'m heading into another call'
    ],
    defaultCharacterId: 'gatekeeper',
    characters: [
      {
        id: 'gatekeeper',
        name: 'Front desk',
        title: 'Receptionist',
        meddicRole: 'gatekeeper',
        personality: 'Polite screener. Asks who is calling and why. May transfer, take a message, or block vendors who ramble.',
        knows: ['priya', 'marcus'],
        opening: 'Northstar Media Events, how may I direct your call?',
        canTransferTo: ['dana', 'priya', 'marcus']
      },
      {
        id: 'dana',
        name: 'Dana',
        title: 'Events lead',
        meddicRole: 'evaluator',
        personality: 'Busy, somewhat skeptical. Short answers. Protects her calendar. Opens with little patience.',
        knows: ['attendees', 'team', 'pain', 'board', 'april', 'fall', 'audience', 'priya', 'marcus', 'time'],
        opening: 'Northstar, this is Dana.',
        canTransferTo: ['priya', 'marcus', 'gatekeeper']
      },
      {
        id: 'priya',
        name: 'Priya',
        title: 'Registration coordinator',
        meddicRole: 'champion',
        personality: 'Friendlier than Dana. Gives operational detail when asked well. Feels the registration pain personally.',
        knows: ['attendees', 'team', 'pain', 'april', 'fall', 'audience', 'priya'],
        opening: 'This is Priya.',
        canTransferTo: ['dana', 'gatekeeper']
      },
      {
        id: 'marcus',
        name: 'Marcus Reyes',
        title: 'VP of Operations',
        meddicRole: 'economic_buyer',
        personality: 'Very short on time. Cares about cost, risk, ROI, and budget timing. Cuts off long pitches.',
        knows: ['board', 'april', 'fall', 'marcus', 'attendees'],
        opening: 'Reyes.',
        canTransferTo: ['dana', 'gatekeeper']
      }
    ]
  },
  stubScenario({
    id: 'siteline-ridgeline',
    title: 'Siteline → Ridgeline Mechanical',
    seller: {
      company: 'Siteline',
      product: 'Construction billing and A/R for specialty subcontractors: pay apps, lien waivers, compliance docs, collections'
    },
    prospectCompany: 'Ridgeline Mechanical',
    context: 'Commercial HVAC/mechanical sub with GC pay-app friction and slow collections.',
    facts: {
      backlog: 'Billing is stuck in spreadsheets and GC portals every month.',
      pain: 'Pay apps get kicked back for missing waivers and math errors.',
      budget: 'Controller owns tools spend; fiscal year resets in July.',
      champion: 'Project accountant Maya tracks every rejection.'
    },
    objections: ['Talk to accounting', 'We use QuickBooks', 'Not changing mid-project'],
    cast: {
      gatekeeper: { name: 'Front desk', title: 'Receptionist', opening: 'Ridgeline Mechanical.' },
      user: { name: 'Maya Chen', title: 'Project accountant', opening: 'Maya speaking.', role: 'champion' },
      buyer: { name: 'Tom Hale', title: 'Controller', opening: 'Hale.' }
    }
  }),
  stubScenario({
    id: 'ascend-harborline',
    title: 'Ascend → Harborline Insurance Agency',
    seller: {
      company: 'Ascend',
      product: 'Insurance financial operations: billing, premium financing, cash application, carrier payables, commission reconciliation'
    },
    prospectCompany: 'Harborline Insurance Agency',
    context: 'Independent P&C agency drowning in agency-bill follow-up and month-end reconciliation.',
    facts: {
      volume: 'Hundreds of agency-bill invoices a month still built by hand.',
      pain: 'Premium financing and carrier payables live in separate spreadsheets.',
      budget: 'Principal approves new fintech spend after Q1 renewals.',
      champion: 'Office manager Leah runs billing day to day.'
    },
    objections: ['Our AMS already does billing', 'Send a one-pager', 'Busy with renewals'],
    cast: {
      gatekeeper: { name: 'Front desk', title: 'Receptionist', opening: 'Harborline Insurance.' },
      user: { name: 'Leah Ortiz', title: 'Office manager', opening: 'This is Leah.', role: 'champion' },
      buyer: { name: 'Greg Pan', title: 'Principal', opening: 'Greg Pan.' }
    }
  }),
  stubScenario({
    id: 'remotepeople-brightpath',
    title: 'Remote People → Brightpath Analytics',
    seller: {
      company: 'Remote People',
      product: 'Global Employer of Record, payroll, and contractor management across 150+ countries'
    },
    prospectCompany: 'Brightpath Analytics',
    context: 'Data analytics firm hiring contractors abroad without local entities.',
    facts: {
      countries: 'Contractors in three countries paid via personal wires.',
      pain: 'Misclassification risk and late local payroll filings worry HR.',
      budget: 'CFO freezes new vendors until headcount plan is signed.',
      champion: 'People ops lead Nina owns international onboarding.'
    },
    objections: ['We only hire contractors', 'Legal is reviewing EOR', 'Call back next quarter'],
    cast: {
      gatekeeper: { name: 'Front desk', title: 'Office coordinator', opening: 'Brightpath Analytics.' },
      user: { name: 'Nina Brooks', title: 'People ops lead', opening: 'Nina here.', role: 'champion' },
      buyer: { name: 'Aaron Kim', title: 'CFO', opening: 'Aaron Kim.' }
    }
  }),
  stubScenario({
    id: 'uare-brightpath-coaching',
    title: 'Uare.ai → Bright Path Coaching',
    seller: {
      company: 'Uare.ai',
      product: 'Human-first AI that learns a coach\'s frameworks and voice to deliver intake, between-session coaching, courses and subscriptions'
    },
    prospectCompany: 'Bright Path Coaching',
    context: 'Boutique coaching practice stuck at capacity between live sessions.',
    facts: {
      clients: 'About forty active 1:1 clients; waitlist growing.',
      pain: 'Clients stall between sessions; no bandwidth for courses.',
      budget: 'Owner-operator decides tools under a few hundred a month.',
      champion: 'Associate coach Sam runs group programs.'
    },
    objections: ['I don\'t want AI talking to clients', 'Already on Kajabi', 'Email me a demo link'],
    cast: {
      gatekeeper: { name: 'Assistant', title: 'Virtual assistant', opening: 'Bright Path Coaching, how can I help?' },
      user: { name: 'Sam Rivera', title: 'Associate coach', opening: 'Sam speaking.', role: 'champion' },
      buyer: { name: 'Jordan Ellis', title: 'Founder', opening: 'Jordan.' }
    }
  }),
  stubScenario({
    id: 'upkeep-crestview',
    title: 'UpKeep → Crestview Food Processing',
    seller: {
      company: 'UpKeep',
      product: 'Mobile-first CMMS: work orders, preventive maintenance, asset tracking, parts inventory, and maintenance analytics'
    },
    prospectCompany: 'Crestview Food Processing',
    context: 'Mid-size plant with paper work orders and unplanned downtime on packaging lines.',
    facts: {
      assets: 'Two packaging lines; downtime logged in notebooks.',
      pain: 'PMs slip; parts stockouts cause weekend callouts.',
      budget: 'Plant manager needs VP Ops sign-off over $10k/year.',
      champion: 'Maintenance supervisor Dee wants mobile work orders.'
    },
    objections: ['We tried a CMMS before', 'IT security review first', 'Capex freeze'],
    cast: {
      gatekeeper: { name: 'Plant receptionist', title: 'Receptionist', opening: 'Crestview Food Processing.' },
      user: { name: 'Dee Morales', title: 'Maintenance supervisor', opening: 'Dee.', role: 'champion' },
      buyer: { name: 'Pat Nguyen', title: 'VP of Operations', opening: 'Pat Nguyen.' }
    }
  }),
  stubScenario({
    id: 'monograph-larkspur',
    title: 'Monograph → Larkspur Architecture Studio',
    seller: {
      company: 'Monograph',
      product: 'Practice management for architecture and design firms: projects, time tracking, budgeting, and financials'
    },
    prospectCompany: 'Larkspur Architecture Studio',
    context: '20-person architecture studio with project budgets drifting in spreadsheets.',
    facts: {
      projects: 'About thirty active projects; utilization is guesswork.',
      pain: 'Time entries late; principals see overruns after the fact.',
      budget: 'Managing principal buys software in the spring planning cycle.',
      champion: 'Studio manager Chris owns project setup.'
    },
    objections: ['Happy with Excel', 'Switching is disruptive', 'Send pricing'],
    cast: {
      gatekeeper: { name: 'Front desk', title: 'Studio coordinator', opening: 'Larkspur Architecture.' },
      user: { name: 'Chris Adeyemi', title: 'Studio manager', opening: 'Chris here.', role: 'champion' },
      buyer: { name: 'Robin Shaw', title: 'Managing principal', opening: 'Robin Shaw.' }
    }
  }),
  stubScenario({
    id: 'amarok-sundown',
    title: 'AMAROK → Sundown Logistics Yard',
    seller: {
      company: 'AMAROK',
      product: 'Electric perimeter security fencing and monitoring for outdoor yards and asset-heavy sites'
    },
    prospectCompany: 'Sundown Logistics Yard',
    context: 'Regional trucking yard with trailer theft and after-hours cut fence incidents.',
    facts: {
      incidents: 'Two trailer thefts last quarter after fence cuts.',
      pain: 'Cameras alone did not stop perimeter breaches.',
      budget: 'Yard GM needs corporate security budget approval.',
      champion: 'Safety lead Omar documents every incident.'
    },
    objections: ['Cameras are enough', 'Landlord owns the fence', 'Get it in writing'],
    cast: {
      gatekeeper: { name: 'Yard office', title: 'Dispatcher', opening: 'Sundown Logistics.' },
      user: { name: 'Omar Singh', title: 'Safety lead', opening: 'Omar.', role: 'champion' },
      buyer: { name: 'Blair Quinn', title: 'Yard GM', opening: 'Blair Quinn.' }
    }
  }),
  stubScenario({
    id: 'orkes-vantage',
    title: 'Orkes → Vantage Pay Systems',
    seller: {
      company: 'Orkes',
      product: 'Workflow orchestration platform (Conductor) for durable microservices workflows, human tasks, and observability'
    },
    prospectCompany: 'Vantage Pay Systems',
    context: 'Payments processor with brittle cron jobs stitching payment and KYC services.',
    facts: {
      stack: 'Homegrown job runners; failed payments need manual replay.',
      pain: 'No visibility across multi-step payment remediation flows.',
      budget: 'CTO funds platform tools from Q2 eng budget.',
      champion: 'Staff engineer Riley owns the workflow backlog.'
    },
    objections: ['We built our own orchestrator', 'Security review queue is long', 'Not a priority this sprint'],
    cast: {
      gatekeeper: { name: 'Front desk', title: 'Office manager', opening: 'Vantage Pay Systems.' },
      user: { name: 'Riley Cho', title: 'Staff engineer', opening: 'Riley.', role: 'champion' },
      buyer: { name: 'Morgan Ade', title: 'CTO', opening: 'Morgan Ade.' }
    }
  })
]

function stubScenario(input: {
  id: string
  title: string
  seller: ColdScenario['seller']
  prospectCompany: string
  context: string
  facts: Record<string, string>
  objections: string[]
  cast: {
    gatekeeper: { name: string; title: string; opening: string }
    user: { name: string; title: string; opening: string; role?: MeddicRole }
    buyer: { name: string; title: string; opening: string }
  }
}): ColdScenario {
  const { cast } = input
  return {
    id: input.id,
    title: input.title,
    stub: true,
    seller: input.seller,
    prospectCompany: input.prospectCompany,
    context: input.context,
    facts: input.facts,
    objections: input.objections,
    defaultCharacterId: 'gatekeeper',
    characters: [
      {
        id: 'gatekeeper',
        name: cast.gatekeeper.name,
        title: cast.gatekeeper.title,
        meddicRole: 'gatekeeper',
        personality: 'Screens callers. Transfers only with a clear reason and name.',
        knows: Object.keys(input.facts).filter(k => k === 'champion'),
        opening: cast.gatekeeper.opening,
        canTransferTo: ['user', 'buyer']
      },
      {
        id: 'user',
        name: cast.user.name,
        title: cast.user.title,
        meddicRole: cast.user.role ?? 'user',
        personality: 'Closer to the daily work. Shares detail when questions are specific.',
        knows: Object.keys(input.facts),
        opening: cast.user.opening,
        canTransferTo: ['buyer', 'gatekeeper']
      },
      {
        id: 'buyer',
        name: cast.buyer.name,
        title: cast.buyer.title,
        meddicRole: 'economic_buyer',
        personality: 'Short on time. Focuses on cost, risk, and timing.',
        knows: Object.keys(input.facts).filter(k => k === 'budget' || k === 'pain'),
        opening: cast.buyer.opening,
        canTransferTo: ['gatekeeper']
      }
    ]
  }
}

export function coldScenarioById(id: string) {
  return COLD_SCENARIOS.find(s => s.id === id)
}

export function publicScenario(scenario: ColdScenario) {
  return {
    id: scenario.id,
    title: scenario.title,
    stub: Boolean(scenario.stub),
    seller: scenario.seller,
    prospectCompany: scenario.prospectCompany,
    context: scenario.context,
    defaultCharacterId: scenario.defaultCharacterId,
    characters: scenario.characters.map(c => ({
      id: c.id,
      name: c.name,
      title: c.title,
      meddicRole: c.meddicRole,
      opening: c.opening
    }))
  }
}
