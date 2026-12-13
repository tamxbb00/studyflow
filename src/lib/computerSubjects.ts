/* Which subjects and courses are about computers, so Typing practice and Coding workouts are offered only there. */

const TITLE = /(comput|program|coding|python|\bjava\b|c\+\+|data ?structure|algorithm|database|dbms|\bsql\b|operating system|software|web (tech|design|develop)|network|cyber|machine learning|artificial intelligence|data (science|analytic|mining)|\bcloud\b|\biot\b|internet of things|information (technology|security)|object[- ]oriented|compiler|digital (logic|principle)|microprocessor|embedded)/i

/* Whole programmes (courses of study) that are computer based. */
const PROGRAMME = /(comput|information technology|artificial intelligence|data science|cyber|software|machine learning|internet of things|business systems|\bbca\b|\bmca\b)/i

/* True when the course title, or the programme it belongs to, is about computers. */
export function isComputerRelated(...names: (string | undefined)[]): boolean {
  return names.some((n) => !!n && TITLE.test(n))
}

export function isComputerProgramme(name: string | undefined): boolean {
  return !!name && PROGRAMME.test(name)
}