/** Both question lists as one, each item knowing where it lives in the report. */
export function allQuestions(report) {
  return ['technical', 'behavioral'].flatMap((type) => report[`${type}Questions`].map((item, index) => ({
    ...item,
    confidence: item.confidence || 0,
    type,
    index,
    id: `${type}-${index}`
  })))
}
