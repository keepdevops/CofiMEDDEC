import { defineFramework } from './cari_define.ts'

export const CHAMP = defineFramework('champ', 'CHAMP', ['champ-challenges.specific', 'champ-authority.named'], [
  { id: 'challenges', name: 'Challenges', rows: [
    { key: 'specific', label: 'Specific challenge', question: 'What challenge is the customer struggling with?',
      action: 'Open with their challenge, not your product, and get one example.',
      ask: 'What is the hardest part of doing this today?',
      situation: 'The first call has been about your features.',
      listenFor: 'A named challenge with an example, told by the customer.',
      dodge: 'Where did your team lose the most time last month?' },
    { key: 'effect', label: 'Effect on the business', question: 'What does the challenge do to their business?',
      action: 'Connect the challenge to money, time or risk using their figures.',
      ask: 'What does this challenge cost the business?',
      situation: 'You know what annoys them but not why it matters.',
      listenFor: 'A cost, delay or risk that the customer states.',
      dodge: 'What did the last failure delay or put at risk?' }
  ] },
  { id: 'authority', name: 'Authority', rows: [
    { key: 'named', label: 'Decision maker named', question: 'Who can approve this, by name and title?',
      action: 'Map who approves and who advises, and check it with a second person.',
      ask: 'Besides you, who needs to approve this?',
      situation: 'Your contact feels the challenge but may not be able to approve a fix.',
      listenFor: 'A name and title, given by the customer.',
      dodge: 'When your team last bought a tool, whose approval did it need?' },
    { key: 'engaged', label: 'Decision maker involved', question: 'What has the decision maker done on this deal so far?', done: true,
      action: 'Invite the decision maker to one short working session.',
      ask: 'Could the person who approves this join our next session?',
      situation: 'The decision maker has not appeared yet.',
      listenFor: 'Something the decision maker has already done, such as joining a meeting or replying.',
      dodge: 'Would you forward our summary to them and tell me what comes back?' }
  ] },
  { id: 'money', name: 'Money', rows: [
    { key: 'source', label: 'Funding source', question: 'Where would the money come from?',
      action: 'Find which budget pays and who controls it.',
      ask: 'Which budget would this come out of?',
      situation: 'The challenge is agreed but nobody has mentioned funding.',
      listenFor: 'A budget or a budget owner named by the customer.',
      dodge: 'Who had to find the money the last time you added something like this?' },
    { key: 'worth', label: 'Worth the price', question: 'How does the customer see the price against the value?',
      action: 'Put the price next to the cost of the challenge and ask them to judge it.',
      ask: 'Set against what this costs you now, how does our price look?',
      situation: 'You have quoted a price and heard nothing back.',
      listenFor: 'The customer says the price is justified, or what would justify it.',
      dodge: 'What return would you need to see within a year?' }
  ] },
  { id: 'priority', name: 'Prioritization', rows: [
    { key: 'rank', label: 'Priority', question: 'Where does fixing this rank against their other priorities?',
      action: 'Tie the challenge to a current company priority.',
      ask: 'Where does this sit against your other priorities this year?',
      situation: 'They agree it matters but keep postponing.',
      listenFor: 'The customer ranks it, or ties it to a named priority.',
      dodge: 'What would have to happen for this to move up the list?' },
    { key: 'timing', label: 'Start date', question: 'When do they want to start, and what drives that?',
      action: 'Agree a start date that has a reason behind it.',
      ask: 'When do you want to start, and why then?',
      situation: 'No start date has been discussed.',
      listenFor: 'A start date and its reason, stated by the customer.',
      dodge: 'Is there a busy period or renewal you need to get ahead of?' }
  ] }
])
