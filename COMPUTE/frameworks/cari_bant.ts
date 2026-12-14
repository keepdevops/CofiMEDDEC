import { defineFramework } from './cari_define.ts'

export const BANT = defineFramework('bant', 'BANT', ['bant-budget.funds', 'bant-authority.named'], [
  { id: 'budget', name: 'Budget', rows: [
    { key: 'funds', label: 'Money is set aside', question: 'What budget exists for this, and how do you know?',
      action: 'Find out whether money is allocated or still has to be requested.',
      ask: 'Is there money set aside for this, and how much?',
      situation: 'The customer is interested but has not mentioned money.',
      listenFor: 'An amount or a budget line, stated by the customer.',
      dodge: 'How have you paid for projects like this before?' },
    { key: 'fit', label: 'Price fits', question: 'How does your price compare with what they can spend?',
      action: 'Give a price range early and ask them to react to it.',
      ask: 'We usually land in this price range. How does that compare with what you planned?',
      situation: 'You have not tested your price against what they can spend.',
      listenFor: 'The customer says the range works, or names the limit.',
      dodge: 'At what price would this need another round of approval?' }
  ] },
  { id: 'authority', name: 'Authority', rows: [
    { key: 'named', label: 'Decision maker named', question: 'Who makes the final decision, by name and title?',
      action: 'Ask your contact who decides, then check it with a second person.',
      ask: 'Who has the final say on this purchase?',
      situation: 'You do not know whether your contact can decide.',
      listenFor: 'A name and title, given by the customer.',
      dodge: 'Who signed off the last purchase like this one?' },
    { key: 'met', label: 'You have met them', question: 'When did you meet the decision maker, and what did they say?', done: true,
      action: 'Ask for a short meeting with a written value summary as the reason.',
      ask: 'Could we spend 20 minutes with the person who decides?',
      situation: 'You have only heard about the decision maker from others.',
      listenFor: 'A meeting that has happened, and something the decision maker said in it.',
      dodge: 'What would that person need to read before agreeing to meet us?' }
  ] },
  { id: 'need', name: 'Need', rows: [
    { key: 'problem', label: 'Specific need', question: 'What problem does the customer need solved?',
      action: 'Replace general interest with one named problem and a recent example.',
      ask: 'What problem are you trying to solve, and when did it last come up?',
      situation: 'The customer asked for a demo without saying why.',
      listenFor: 'A specific problem with a real example, told by the customer.',
      dodge: 'Can you walk me through the last time this went wrong?' },
    { key: 'impact', label: 'Cost of the problem', question: 'What does the problem cost them today?',
      action: 'Work out the yearly cost with their own figures.',
      ask: 'What does this problem cost you in a year?',
      situation: 'The problem is clear but its size is not.',
      listenFor: 'A cost figure or concrete loss stated by the customer.',
      dodge: 'How many people work around it, and how many hours a week?' }
  ] },
  { id: 'timeline', name: 'Timeline', rows: [
    { key: 'date', label: 'Target date', question: 'By when do they need this in place, and why then?',
      action: 'Find the event that makes the date matter.',
      ask: 'When do you need this working, and what happens on that date?',
      situation: 'You have a vague "this year".',
      listenFor: 'A date and the reason for it, stated by the customer.',
      dodge: 'What would go wrong if this slipped by six months?' },
    { key: 'confirmed', label: 'Steps confirmed', question: 'Who at the customer has confirmed the steps to that date, and what did they say?', done: true,
      action: 'Send the dated steps back in writing and ask for corrections.',
      ask: 'Have we got these steps and dates right?',
      situation: 'The plan to the date exists only in your notes.',
      listenFor: 'A named person has replied, confirming or correcting the dates.',
      dodge: 'Which of these dates are you least sure about?' }
  ] }
])
