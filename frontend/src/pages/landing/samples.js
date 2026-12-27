// Made-up jobs for the landing page.
// clue is the part of a line that gives the question away, moves are ways to start the answer.
// practice is one question answered twice, changed is what the second answer did better.
export const JOBS = [
  {
    id: 'backend',
    label: 'Backend engineer',
    ad: {
      company: 'Tillbrook Payments',
      place: 'Remote, within three hours of London',
      pay: '£70,000 to £85,000',
      terms: 'Full-time',
      posted: 'Posted 4 days ago',
      about: 'Eleven thousand small shops take card payments through us. We’re a team of nine engineers, and you’d be the tenth.',
      more: [['Take a turn on call, one week in six.'], ['Three or more years building web services.']]
    },
    post: [
      {
        line: 'You’ll look after the service that takes our payments.',
        clue: 'takes our payments',
        type: 'technical',
        question: 'A payment went through twice. Walk me through your first hour.',
        how: 'Stop it spreading, find who was charged, refund them, then look for the cause. Name idempotency keys when you get to the fix.',
        moves: [
          { level: 1, text: 'Check the logs for the cause', note: 'The customer is still out of money, and it may be happening to others right now.' },
          { level: 2, text: 'Refund that customer', note: 'Kind, and needed. But how many more were charged while you did it?' },
          { level: 3, text: 'Stop it happening to anyone else', note: 'That limits the damage. Now I want to hear how you’d find everyone it hit.' }
        ]
      },
      {
        line: 'We deploy several times a day, without a QA team.',
        clue: 'without a QA team',
        type: 'behavioral',
        question: 'Tell me about a bug you shipped, and how you found out.',
        how: 'Pick a real one. Say how long it was live, who told you, and what you changed so it couldn’t come back.',
        moves: [
          { level: 1, text: '“I’m careful, so not much gets past me.”', note: 'Everyone ships bugs. Either you don’t notice yours, or you won’t tell me.' },
          { level: 3, text: '“I shipped one last spring. It was live for two hours.”', note: 'A real bug, with a number on it. I’ll believe the rest.' },
          { level: 2, text: '“Our tests missed one once, but we fixed it fast.”', note: 'There’s a story in there. Who’s “we”, though, and how fast is fast?' }
        ]
      },
      {
        line: 'Node.js, PostgreSQL, and some old PHP we’re replacing.',
        clue: 'some old PHP we’re replacing',
        type: 'technical',
        question: 'How would you move one endpoint off the old PHP app without downtime?',
        how: 'Send a small share of traffic to the new one, compare the responses, then widen it. Say how you’d roll back.',
        moves: [
          { level: 1, text: 'Rewrite it, then switch over on a quiet night', note: 'That’s the downtime I asked you to avoid, just at 3 a.m.' },
          { level: 3, text: 'Send a small share of traffic to a new one', note: 'You can compare the two, and you can go back. That’s the job.' },
          { level: 2, text: 'Write tests for what the PHP does today', note: 'A good habit. It gets you ready to move, but I asked how you’d move.' }
        ]
      },
      {
        line: 'You’re comfortable asking “why” in a planning meeting.',
        clue: 'asking “why”',
        type: 'behavioral',
        question: 'When did you last talk someone out of building something?',
        how: 'Say what you asked, what you learned from the answer, and what got built instead.',
        moves: [
          { level: 3, text: '“I asked who had wanted it, and nobody knew.”', note: 'One question, and weeks of work saved. That’s who we’re missing.' },
          { level: 1, text: '“I usually go with what the team decides.”', note: 'We already have people who do that.' },
          { level: 2, text: '“I told them it was over-engineered.”', note: 'You spoke up, and I like that. Did it change anyone’s mind?' }
        ]
      }
    ],
    practice: [
      {
        text: 'First I’d look at the logs and try to reproduce it. Payments are critical, so I’d be very careful. Then I’d fix the bug and deploy.',
        score: 4,
        verdict: 'You went straight for the bug, and the customers are still charged.',
        marks: [
          { quote: 'look at the logs', kind: 'vague', note: 'For what? Say which request you’d search for.' },
          { quote: 'try to reproduce it', kind: 'strong', note: 'A good step, once the charges have stopped.' },
          { quote: 'Payments are critical, so I’d be very careful', kind: 'cut', note: 'They know. Use the time to say what you’d do.' }
        ]
      },
      {
        text: 'I’d turn off retries so nobody else gets charged twice. Then I’d pull every order with two charges since the last deploy, and refund those people before I look for the cause. The fix is probably an idempotency key on the charge request.',
        score: 9,
        verdict: 'Customers first, then a cause you can name.',
        changed: 'You stopped the double charges and paid people back before you went looking for the bug.',
        marks: [
          { quote: 'turn off retries', kind: 'strong', note: 'This stops it getting worse.' },
          { quote: 'refund those people before I look for the cause', kind: 'strong', note: 'The order they were hoping for.' },
          { quote: 'probably', kind: 'vague', note: 'Say how you’d check.' }
        ]
      }
    ]
  },
  {
    id: 'store',
    label: 'Store manager',
    ad: {
      company: 'Fell & Heather',
      place: 'Sheffield city centre',
      pay: '£34,000 a year, plus bonus',
      terms: 'Full-time, weekends on a rota',
      posted: 'Posted yesterday',
      about: 'We sell boots, waterproofs and good advice. Sheffield is our busiest shop, and its manager is moving to head office.',
      more: [['Open up, cash up, and keep the window looking good.'], ['Two or more years running a shop floor.']]
    },
    post: [
      {
        line: 'You’ll run a team of fourteen, most of them part-time.',
        clue: 'most of them part-time',
        type: 'technical',
        question: 'Two people call in sick on a Saturday morning. What do you do?',
        how: 'Say who you call first, what you stop doing on the floor, and when you’d step onto a till yourself.',
        moves: [
          { level: 3, text: 'Text the people who asked for extra hours', note: 'You had that list before the phone rang.' },
          { level: 2, text: 'Call down the rota until someone says yes', note: 'It might work. It’s also an hour on the phone while the shop fills up.' },
          { level: 1, text: 'Push through with whoever’s there', note: 'The people who did turn up pay for it. That’s how they end up leaving.' }
        ]
      },
      {
        line: 'Shrinkage was 2.1% last year, and we want it lower.',
        clue: 'we want it lower',
        type: 'technical',
        question: 'How would you bring shrinkage down in your first three months?',
        how: 'Start with where it goes missing: deliveries, fitting rooms or tills. Pick one, say what you’d measure, and name a target.',
        moves: [
          { level: 1, text: 'Put up more cameras', note: 'You’ve spent my money before you know where the stock goes.' },
          { level: 3, text: 'Find out where the stock goes missing', note: 'Deliveries, fitting rooms and tills each need a different fix. Good.' },
          { level: 2, text: 'Ask the team to keep an eye out', note: 'Worth doing. What should they be watching for?' }
        ]
      },
      {
        line: 'You enjoy coaching people who are new to retail.',
        clue: 'new to retail',
        type: 'behavioral',
        question: 'Tell me about someone you trained who struggled at first.',
        how: 'Say what they found hard, what you tried first, and how you knew it had worked.',
        moves: [
          { level: 1, text: '“They got there in the end. I’m very patient.”', note: 'I know how it ended and what you’re like. What did you do?' },
          { level: 2, text: '“I paired them with my best seller.”', note: 'Sensible. Did you know what was going wrong first?' },
          { level: 3, text: '“She froze at the till, so we practiced after closing.”', note: 'You saw the exact problem and worked on that. I can picture it.' }
        ]
      },
      {
        line: 'You have the difficult conversations early.',
        clue: 'early',
        type: 'behavioral',
        question: 'Tell me about a warning you had to give, and what happened next.',
        how: 'Say what you saw, how soon you spoke to them, and how things stood a month later.',
        moves: [
          { level: 1, text: '“I try not to let it come to that.”', note: 'So did the last manager.' },
          { level: 3, text: '“I spoke to him the second time he was late.”', note: 'The second time, not the tenth. That’s what “early” means here.' },
          { level: 2, text: '“I followed the company process.”', note: 'Good to know you would. I still don’t know how it went.' }
        ]
      }
    ],
    practice: [
      {
        text: 'I’d call around and see who can come in. I’m good under pressure, so I’d make it work. We always found someone in the end.',
        score: 3,
        verdict: 'This is hope. They asked for the plan.',
        marks: [
          { quote: 'call around', kind: 'vague', note: 'Who first, and why them?' },
          { quote: 'I’m good under pressure', kind: 'cut', note: 'Let the plan show it.' },
          { quote: 'We always found someone', kind: 'strong', note: 'You’ve done this before. Tell them about one of those days.' }
        ]
      },
      {
        text: 'I keep a list of four people who want extra hours, and I text all of them at once. Until someone arrives I close one till and work the other myself. I’d put my best person on the fitting rooms.',
        score: 8,
        verdict: 'A plan that existed before Saturday did.',
        changed: 'You said who you’d ask, and what you’d do on the floor until they arrive.',
        marks: [
          { quote: 'a list of four people who want extra hours', kind: 'strong', note: 'You saw this coming.' },
          { quote: 'I close one till and work the other myself', kind: 'strong', note: 'A choice they can picture.' },
          { quote: 'my best person', kind: 'vague', note: 'Best at what?' }
        ]
      }
    ]
  },
  {
    id: 'analyst',
    label: 'Marketing analyst',
    ad: {
      company: 'Weeknight Box',
      place: 'Austin, two days a week in the office',
      pay: '$78,000 to $90,000',
      terms: 'Full-time',
      posted: 'Posted 6 days ago',
      about: 'We send dinner for four to 60,000 homes a week. Marketing is our second biggest cost, after food.',
      more: [['Send the Monday numbers to the whole company.'], ['Two or more years in a similar job.']]
    },
    post: [
      {
        line: 'You’ll tell us which channels to stop paying for.',
        clue: 'stop paying for',
        type: 'technical',
        question: 'Our podcast ads look expensive. How would you decide whether to cut them?',
        how: 'Say why the obvious number misleads, then describe one small test that would settle it.',
        moves: [
          { level: 1, text: 'Compare the cost per sign-up with other channels', note: 'Nobody clicks on a podcast, so that number is wrong before you start.' },
          { level: 2, text: 'Ask new customers where they heard of us', note: 'Cheap and useful. People misremember, so what would you check it against?' },
          { level: 3, text: 'Turn them off in two cities and watch', note: 'A test I could explain to my boss. That’s an answer.' }
        ]
      },
      {
        line: 'You write your own SQL.',
        clue: 'your own SQL',
        type: 'technical',
        question: 'How would you find customers who cancelled and then came back?',
        how: 'Define “came back” first: how long a gap counts? Then talk through the join.',
        moves: [
          { level: 3, text: 'Ask how long a gap counts as leaving', note: 'The query is easy once that’s settled. Most people skip it.' },
          { level: 2, text: 'Join cancellations to later orders', note: 'The right join. But is someone who paused for a week in there?' },
          { level: 1, text: 'Look for people who signed up twice', note: 'They keep their account when they cancel, so you’d miss almost all of them.' }
        ]
      },
      {
        line: 'You can explain a chart to people who don’t like charts.',
        clue: 'people who don’t like charts',
        type: 'behavioral',
        question: 'Tell me about a time nobody acted on your analysis.',
        how: 'Be honest about why it didn’t land, then say what you did differently the next time.',
        moves: [
          { level: 1, text: '“I sent the charts around again.”', note: 'Same charts, same result.' },
          { level: 2, text: '“They were busy with a launch.”', note: 'Probably true. What would you do with a busy team next time?' },
          { level: 3, text: '“I’d shown nine charts. They needed one.”', note: 'You found your own part in it, and I know what you’d change.' }
        ]
      },
      {
        line: 'Our data is messy.',
        clue: 'messy',
        type: 'behavioral',
        question: 'Tell me about a number you reported that turned out to be wrong.',
        how: 'Say how you found it, who you told and how fast, and the check you added.',
        moves: [
          { level: 3, text: '“I found it on a Tuesday and told them that day.”', note: 'You found it, you owned it, and you were quick.' },
          { level: 1, text: '“The source data was wrong.”', note: 'It’s always wrong here. Who was checking it?' },
          { level: 2, text: '“I corrected it in the next report.”', note: 'Fixed. Did anyone who’d used the old number find out?' }
        ]
      }
    ],
    practice: [
      {
        text: 'I’d look at the return on the podcast ads compared to other channels. If it’s low, we should cut them. Data is really important for decisions like this.',
        score: 4,
        verdict: 'A fair start, but podcasts hide their return. That’s the trap in the question.',
        marks: [
          { quote: 'look at the return', kind: 'vague', note: 'How, when nobody clicks on a podcast?' },
          { quote: 'compared to other channels', kind: 'strong', note: 'Comparing is right. Pick a number you can trust.' },
          { quote: 'Data is really important for decisions like this', kind: 'cut', note: 'You’re the analyst. They assume it.' }
        ]
      },
      {
        text: 'I’d stop them in two cities for a month and leave them running everywhere else. If sign-ups in those cities don’t drop, the ads aren’t earning their cost. I’d also ask new customers where they heard of us, because podcast codes miss most people.',
        score: 9,
        verdict: 'A test that anyone in the room can follow.',
        changed: 'You stopped relying on a number that podcasts can’t give you, and found a way to get a real one.',
        marks: [
          { quote: 'stop them in two cities for a month', kind: 'strong', note: 'A real experiment, and a cheap one.' },
          { quote: 'podcast codes miss most people', kind: 'strong', note: 'You know where the data is weak.' }
        ]
      }
    ]
  }
]

const OPENERS = [
  { type: 'behavioral', question: 'Tell me about yourself.' },
  { type: 'behavioral', question: 'Why are you leaving your job?' }
]

export function deckFor(job) {
  const [first, second, ...rest] = job.post.filter((item) => item.question)
  return [first, OPENERS[0], second, ...rest, OPENERS[1]]
}

// from is the shortest plan that includes the item
const PLAN = [
  { from: 2, focus: 'Your opener, out loud' },
  { from: 3, focus: 'The biggest gap in your resume' },
  { from: 5, focus: 'Technical questions, first half' },
  { from: 4, focus: 'Three stories that end in a result' },
  { from: 8, focus: 'The second gap' },
  { from: 6, focus: 'Technical questions, second half' },
  { from: 7, focus: 'A first mock interview' },
  { from: 9, focus: 'Fix your two weakest answers' },
  { from: 10, focus: 'Behavioral questions' },
  { from: 12, focus: 'The third gap' },
  { from: 11, focus: 'Read up on the company' },
  { from: 13, focus: 'What you’ll ask them' },
  { from: 14, focus: 'A second mock interview' },
  { from: 1, focus: 'Read your notes once, then stop' }
]

export const planFor = (days) => PLAN.filter((item) => item.from <= days).map((item) => item.focus)

export const FAQ = [
  {
    question: 'Can I get interview questions from a job description?',
    answer: 'Yes, that’s where it starts. Paste the job description and it works out what that team cares about, then writes the questions it’s likely to lead to. Add your resume and each one also shows how you could answer from your own experience.'
  },
  {
    question: 'Is it free?',
    answer: 'Yes. You need an account, and there’s a limit on how much the AI writes for you each hour. You can see three questions from your own job post without an account.'
  },
  {
    question: 'What do I need to start?',
    answer: 'The job post, and your resume as a PDF or pasted text. A few lines about yourself help, but you can leave them out.'
  },
  {
    question: 'Do I have to talk out loud?',
    answer: 'You can type every answer. Talking is closer to the real thing, though. It writes down what you said, and you can fix the text before it’s marked. The recording goes to Google’s Gemini for that, and we don’t keep it.'
  },
  {
    question: 'Will it make things up about me?',
    answer: 'It’s told to use only what your resume and description say, and to leave a blank where a detail is missing. AI still gets things wrong, so read every resume and letter before you send it.'
  },
  {
    question: 'What happens to my resume?',
    answer: 'It’s saved in your account, where you can open it again, and its text is sent to Google’s Gemini to write your reports. You can delete a report, your saved resume or the whole account whenever you like.'
  },
  {
    question: 'Does it work outside tech?',
    answer: 'Yes. The questions come from the post you paste, so “technical” means whatever that job calls technical, from stocktakes to patient handover.'
  }
]

// Starting cards for the board demo. note is fixed text so the prerendered page never goes stale.
export const TRACKED = [
  { _id: 'designer', title: 'Product designer', company: 'Larkfield Studio', status: 'saved' },
  { _id: 'analyst', title: 'Data analyst', company: 'Weeknight Box', status: 'applied', note: 'Applied last week' },
  { _id: 'backend', title: 'Backend engineer', company: 'Tillbrook Payments', status: 'interviewing', note: 'Interview Thursday at 2:30 PM', questionCount: 6, readiness: [2, 1, 2, 1] },
  { _id: 'store', title: 'Store manager', company: 'Fell & Heather', status: 'offer', questionCount: 6, readiness: [0, 0, 1, 5] }
]
