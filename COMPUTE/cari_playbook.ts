export type Play = { action: string; ask: string }

const play = (action: string, ask: string): Play => ({ action, ask })

export const PLAYBOOK: Record<string, Play> = {
  'metrics.outcome': play('Turn the benefit into a number with a unit and a time frame.', 'If this works, which number on your dashboard changes?'),
  'metrics.baseline': play('Get the current value from a report or the process owner.', 'Where does that number stand today, and who tracks it?'),
  'metrics.target': play('Agree a target and a date, then write it into your proposal.', 'What result would make this clearly worth it, and by when?'),
  'metrics.confirmed': play('Send a written value summary and ask the customer to correct it.', 'Does this summary of the numbers match how you see it?'),
  'buyer.named': play('Ask your Champion who signs, then verify it with a second person.', 'Who gives the final yes on a purchase of this size?'),
  'buyer.budget': play('Find out where the money sits and who can reallocate it.', 'Is this funded already, and if not, who can fund it?'),
  'buyer.met': play('Request an executive meeting, offering the value summary as the reason.', 'Could we spend 20 minutes with your executive sponsor on the expected outcome?'),
  'buyer.measure': play('Tie your proposal to the measure the buyer reports upward.', 'Twelve months from now, how will you judge this decision?'),
  'criteria.technical': play('List every technical requirement and mark which you meet.', 'What must any solution do on day one?'),
  'criteria.business': play('Capture price, risk, support and vendor requirements.', 'Beyond features, what will the decision be judged on?'),
  'criteria.written': play('Offer a draft evaluation matrix and ask them to rank it.', 'Could we agree the criteria and their weights in writing?'),
  'criteria.influence': play('Propose criteria that reward what only you do well.', 'Would it help if we shared what other teams evaluate for this?'),
  'process.steps': play('Build a dated close plan and have the customer confirm it.', 'Working back from your go-live, what has to happen and when?'),
  'process.approvers': play('Map each approver and veto holder, and who covers each one.', 'Who else needs to approve, and who could stop it?'),
  'process.event': play('Find a dated consequence, or treat the close date as unproven.', 'What happens if this slips by a quarter?'),
  'process.confirmed': play('Send the decision steps back in writing and ask for corrections.', 'Have we got these steps and dates right?'),
  'paper.steps': play('List each review and signature step with a date, then check it with procurement.', 'What has to happen between your yes and a signed contract?'),
  'paper.owners': play('Get a named contact for each review and for signature.', 'Who handles the legal, security and purchasing reviews, and who signs?'),
  'paper.lead': play('Work back from the close date using how long they really take.', 'How long did your last contract of this size take to sign?'),
  'paper.started': play('Send your standard terms and security answers now, not after selection.', 'Can your legal and security teams start their review now?'),
  'pain.specific': play('Replace general interest with one named problem and an example.', 'When did this problem last hurt, and what happened?'),
  'pain.cost': play('Calculate the yearly cost of the current way with their figures.', 'What does living with this cost you in a year?'),
  'pain.owner': play('Connect the pain to a leader who is measured on it.', 'Which leader is most affected by this problem?'),
  'pain.urgency': play('Link the pain to a current company priority or deadline.', 'Where does this sit against your other priorities this year?'),
  'champion.named': play('Find the person who gains most and ask them for help.', 'Who else here wants this fixed as much as you do?'),
  'champion.influence': play('Test access: ask them to set up a meeting with the buyer.', 'Would you be willing to introduce us to the decision maker?'),
  'champion.win': play('Learn what success does for their role and support it.', 'What would a successful project mean for you personally?'),
  'champion.acted': play('Give them a small task and see whether they deliver.', 'Could you share the draft business case internally and tell us the reaction?'),
  'competition.rivals': play('Name every alternative, including no decision.', 'What other options are you weighing, including doing nothing?'),
  'competition.strengths': play('Prepare an answer for each strength of the alternative.', 'What do you like about the other options?'),
  'competition.differentiator': play('Prove one capability the customer needs that others lack.', 'Which capability would be hardest for you to do without?'),
  'competition.view': play('Ask your Champion for an honest ranking and close the gap.', 'If you had to choose today, how would you rank the options and why?')
}
