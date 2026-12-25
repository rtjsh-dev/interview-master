export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const fileSlug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'interview'

const questionMarkdown = (item) => [
  `### ${item.question}`,
  `**Why they ask:** ${item.intention}`,
  `**How to answer:** ${item.answer}`,
  item.note && `**My note:** ${item.note}`
].filter(Boolean).join('\n\n')

export function reportToMarkdown(report) {
  const list = (items) => items.map((item) => `- ${item}`).join('\n')
  const sections = [
    `# ${report.title}${report.company ? ` at ${report.company}` : ''}`,
    `Match score: ${report.matchScore}%`,
    report.summary,
    report.strengths?.length && `## Strengths\n\n${list(report.strengths)}`,
    report.skillGaps?.length && `## Skill gaps\n\n${list(report.skillGaps.map((gap) => (
      `**${gap.skill}** (${gap.severity} priority)${gap.action ? `: ${gap.action}` : ''}`
    )))}`,
    '## Technical questions',
    ...report.technicalQuestions.map(questionMarkdown),
    '## Behavioral questions',
    ...report.behavioralQuestions.map(questionMarkdown),
    '## Preparation plan',
    ...report.preparationPlan.map((day) => `### Day ${day.day}: ${day.focus}\n\n${day.tasks.map((task, index) => (
      `- [${day.doneTasks?.includes(index) ? 'x' : ' '}] ${task}`
    )).join('\n')}`),
    report.coverLetter?.body && `## Cover letter\n\n${report.coverLetter.body}`
  ]
  return `${sections.filter(Boolean).join('\n\n')}\n`
}
