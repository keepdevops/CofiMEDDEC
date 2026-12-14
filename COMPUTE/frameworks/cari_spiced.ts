import { defineFramework } from './cari_define.ts'

export const SPICED = defineFramework('spiced', 'SPICED', ['spiced-pain.problem', 'spiced-decision.who'], [
  { id: 'situation', name: 'Situation', rows: [
    { key: 'today', label: 'How they work today', question: 'How does the customer handle this today?',
      action: 'Learn their current process before pitching anything.',
      ask: 'How do you handle this today, from start to finish?',
      situation: 'You are about to pitch without knowing their setup.',
      listenFor: 'The current process or tools, described by the customer.',
      dodge: 'Could you show me the screen or sheet you use for it?' },
    { key: 'scale', label: 'Size of the operation', question: 'How many people, sites or transactions are involved?',
      action: 'Collect the few numbers that size the deal.',
      ask: 'How many people touch this, and how often?',
      situation: 'You cannot tell whether this is a small or a large deal.',
      listenFor: 'A count stated by the customer.',
      dodge: 'Roughly how many went through last week?' }
  ] },
  { id: 'pain', name: 'Pain', rows: [
    { key: 'problem', label: 'Specific pain', question: 'What pain made them talk to you?',
      action: 'Get one concrete incident, not a wish list.',
      ask: 'What made you take this call?',
      situation: 'They say things "could be better".',
      listenFor: 'A specific problem with a real incident, told by the customer.',
      dodge: 'What was the last thing that made someone complain?' },
    { key: 'felt', label: 'Who feels it', question: 'Who personally feels the pain?',
      action: 'Find the person whose work or targets suffer.',
      ask: 'Who feels this most, and how does it affect them?',
      situation: 'The pain has no owner yet.',
      listenFor: 'A named person or role and the effect on them, from the customer.',
      dodge: 'Who gets the call when it goes wrong?' }
  ] },
  { id: 'impact', name: 'Impact', rows: [
    { key: 'measured', label: 'Measured impact', question: 'What measurable result would solving this bring?',
      action: 'Turn the benefit into a number with a unit and a time frame.',
      ask: 'If this is fixed, which number changes and by how much?',
      situation: 'The benefit is described only in adjectives.',
      listenFor: 'A number or target that the customer states.',
      dodge: 'What is that figure today, and what would be good enough?' },
    { key: 'personal', label: 'Personal impact', question: 'What does success mean for the people involved?',
      action: 'Learn what your contact gains and support it.',
      ask: 'What would fixing this mean for you personally?',
      situation: 'You do not know why your contact is pushing.',
      listenFor: 'A personal gain the contact describes in their own words.',
      dodge: 'What would this take off your plate?' }
  ] },
  { id: 'event', name: 'Critical Event', rows: [
    { key: 'date', label: 'Date that matters', question: 'What dated event means this must be solved?',
      action: 'Find a real deadline, or treat the close date as unproven.',
      ask: 'Is there a date by which this has to be working?',
      situation: 'Nothing obvious forces a decision.',
      listenFor: 'A date tied to an event, stated by the customer.',
      dodge: 'When is the next renewal, audit or launch that touches this?' },
    { key: 'miss', label: 'Cost of missing it', question: 'What happens to the customer if they miss that date?',
      action: 'Ask what missing the date would cost and write it down.',
      ask: 'What happens if it is not ready by then?',
      situation: 'You have a date but no consequence.',
      listenFor: 'A consequence the customer describes.',
      dodge: 'Who would have to explain it if that date were missed, and what would they say?' }
  ] },
  { id: 'decision', name: 'Decision', rows: [
    { key: 'who', label: 'Who decides', question: 'Who makes the decision and who else weighs in?',
      action: 'Map approvers and vetoes, and check it with a second person.',
      ask: 'Who decides, and who else gets a say?',
      situation: 'Only one person has been involved.',
      listenFor: 'Names of the decision maker and others, given by the customer.',
      dodge: 'Who was involved the last time you bought something like this?' },
    { key: 'process', label: 'Process confirmed', question: 'Who at the customer has confirmed the decision steps, and what did they say?', done: true,
      action: 'Send the decision steps back in writing and ask for corrections.',
      ask: 'Is this how the decision will be made, with these dates?',
      situation: 'The decision process is your own guess.',
      listenFor: 'A named person has replied, confirming or correcting the steps.',
      dodge: 'Which step here do you expect to take longest?' }
  ] }
])
