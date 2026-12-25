/** The interviewer's marks on an answer. */
export const MARKS = { cut: 'Cut', vague: 'Vague', strong: 'Keep' }

function sentences(text) {
  if (!Intl.Segmenter) return [{ index: 0, segment: text }]
  return [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)]
}

/**
 * Splits an answer into sentences, each with its highlighted parts and the notes that go beside it.
 * `order` counts the marks from the top, so they can be drawn one after another.
 * `starts` is true for the part a mark begins with, since a mark can run on into the next sentence.
 * A mark whose quote isn't in the text is left out.
 */
export function markUp(text, marks) {
  const found = marks
    .map((mark) => ({ ...mark, start: text.indexOf(mark.quote), end: text.indexOf(mark.quote) + mark.quote.length }))
    .filter((mark) => mark.start >= 0 && MARKS[mark.kind])
    .sort((a, b) => a.start - b.start)
    .map((mark, order) => ({ ...mark, order }))

  return sentences(text).filter(({ segment }) => segment.trim()).map(({ index: from, segment }) => {
    const to = from + segment.length
    const parts = []
    let at = from
    for (const mark of found) {
      const start = Math.max(mark.start, at)
      const end = Math.min(mark.end, to)
      if (start >= end) continue
      if (start > at) parts.push({ text: text.slice(at, start) })
      parts.push({ text: text.slice(start, end), kind: mark.kind, order: mark.order, starts: start === mark.start })
      at = end
    }
    if (at < to) parts.push({ text: text.slice(at, to) })
    return { from, parts, notes: found.filter((mark) => mark.start >= from && mark.start < to) }
  })
}
