// Call scripts for the MEDDICC Help section. The opening question comes from the playbook.
// "listenFor" names customer evidence, the only thing the grader scores as 2.

export type Scenario = { situation: string; listenFor: string; dodge: string }

const script = (situation: string, listenFor: string, dodge: string): Scenario => ({ situation, listenFor, dodge })

export const SCENARIOS: Record<string, Scenario> = {
  'metrics.outcome': script('The customer likes the idea but has not said what result they expect.', 'A measurable result, named by someone at the customer.', 'What would you want to be doing less of, or more of, a year from now?'),
  'metrics.baseline': script('You have a goal but no figure for where it stands today.', 'A current figure from a named person or a report they show you.', 'Is there a report where that number shows up?'),
  'metrics.target': script('Nobody has said how much improvement is enough.', 'A target value and a date, stated by the customer.', 'What is the smallest change that would still be worth doing?'),
  'metrics.confirmed': script('The numbers are your estimate and nobody has checked them.', 'A named person has replied, confirming or correcting your figures.', 'Which of these figures looks furthest off to you?'),
  'buyer.named': script('Your contact likes the product but has not said who signs.', 'A name and title, given by the customer.', 'When this gets to approval, whose signature is it?'),
  'buyer.budget': script('You have a name but no proof that this person controls the money.', 'The customer describes a budget this person has released or moved.', 'Who approved the last purchase of this size?'),
  'buyer.met': script('You have heard about the Economic Buyer but have not met them.', 'A meeting that has happened, and something the buyer said or did in it.', 'What would the person who signs need to see before giving us 20 minutes?'),
  'buyer.measure': script('You do not know how the Economic Buyer will judge success.', 'A measure the buyer states, or one quoted from their own document.', 'What does the person who signs report on each quarter?'),
  'criteria.technical': script('You have seen a demo wish list but no hard requirements.', 'Requirements the customer states or sends in writing.', 'What has ruled out a tool here before?'),
  'criteria.business': script('The talk so far has been about features only.', 'Price, risk, support or vendor terms named by the customer.', 'What does purchasing usually ask of a new vendor?'),
  'criteria.written': script('The criteria have only been mentioned in conversation.', 'A written, ranked list that the customer has shown you.', 'Could you send me the list you are working from, even a rough one, with the top items marked?'),
  'criteria.influence': script('The criteria may have been written around another vendor.', 'The customer adds or re-ranks a criterion after your suggestion.', 'Is there anything from our conversations you would now add to the list?'),
  'process.steps': script('You have a close date but not the steps that lead to it.', 'Dated steps that the customer lays out.', 'What is the very next step on your side, and when is it?'),
  'process.approvers': script('Only your contact has been involved so far.', 'Names of approvers and anyone with a veto, given by the customer.', 'Who was involved the last time you bought something like this?'),
  'process.event': script('Nothing obvious happens if the decision slips.', 'A dated consequence the customer describes.', 'What made you start looking now?'),
  'process.confirmed': script('You have a picture of the process that nobody has checked.', 'A named person has confirmed or corrected the steps and dates.', 'Which of these dates are you least sure about?'),
  'paper.steps': script('You expect a yes soon but do not know what comes before signature.', 'Legal, security and procurement steps with dates, from the customer.', 'Who in purchasing could walk us through their checklist?'),
  'paper.owners': script('You do not know who handles the paperwork.', 'A named owner for each review and a named signer.', 'Who did you go to for your last software contract?'),
  'paper.lead': script('Your close date assumes the paperwork will be quick.', 'How long a recent contract really took, from someone at the customer.', 'Has a contract here ever taken longer than planned, and why?'),
  'paper.started': script('Selection is close and no documents have moved.', 'A document that has been sent or is under review now.', 'Could we get the security questionnaire started this week to save time later?'),
  'pain.specific': script('The customer says they want to improve but names no problem.', 'A specific problem with a real example, told by the customer.', 'Can you walk me through the last time this went wrong?'),
  'pain.cost': script('The problem is clear but its cost is not.', 'A cost figure or concrete loss the customer states.', 'How many people spend time working around it, and how often?'),
  'pain.owner': script('You do not know which leader feels the problem.', 'A named person and their role, with the effect on them.', 'Who gets the call when this goes wrong?'),
  'pain.urgency': script('The problem is real but could wait.', 'A priority or deadline the customer says this is tied to.', 'What would have to happen for this to move up the list?'),
  'champion.named': script('People are friendly but nobody is pushing for you.', 'A named insider who says they want this to happen.', 'Who would be most disappointed if this project stopped?'),
  'champion.influence': script('You have a supporter but do not know their reach.', 'Something they changed before, or a meeting they have set up.', 'What was the last change you got approved here?'),
  'champion.win': script('You do not know why your contact cares.', 'A personal gain they describe in their own words.', 'What would this take off your plate?'),
  'champion.acted': script('Your supporter talks well but you have not seen them act.', 'Something they have already done for you when you were not there.', 'Would you pass this one-page summary to your team and tell me what they say?'),
  'competition.rivals': script('You assume you are the only option.', 'Each alternative named by the customer, including doing nothing.', 'If this did not go ahead, what would you do instead?'),
  'competition.strengths': script('You know who else is in the running but not why.', 'A strength of an alternative, described by the customer.', 'What did you see elsewhere that you want to keep?'),
  'competition.differentiator': script('You have a strong feature but no sign the customer needs it.', 'The customer says they need something only you do.', 'What have you not yet seen any option do well?'),
  'competition.view': script('You do not know where you stand.', 'A ranking and reasons from your Champion.', 'What would the others have to do to beat us, in your view?')
}
