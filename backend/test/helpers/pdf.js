/** A small real PDF holding `text`, padded to `size` bytes when that's given. */
function makePdf(text, size = 0) {
  const build = (padding) => {
    const lines = text.match(/.{1,80}/g).map((line) => `(${line}) Tj T*`).join("\n")
    const content = `BT /F1 12 Tf 14 TL 60 760 Td\n${lines}\nET`
    const objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
      `<< /Length ${String(padding).padStart(8, "0")} >>\nstream\n${"0".repeat(padding)}\nendstream`
    ]
    let pdf = "%PDF-1.4\n"
    const offsets = objects.map((object, index) => {
      const at = pdf.length
      pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
      return `${String(at).padStart(10, "0")} 00000 n \n`
    })
    const start = String(pdf.length).padStart(10, "0")
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`
    return Buffer.from(pdf, "latin1")
  }
  return size ? build(size - build(0).length) : build(0)
}

module.exports = { makePdf }
