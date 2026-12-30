import type { ExamForm, Field } from './types'

export type Group =
  | 'deutsch' | 'mathe' | 'fs' | 'fsSpaet' | 'nw' | 'inf' | 'infSpaet' | 'geschichte' | 'religion'
  | 'pug' | 'geoWr' | 'kunstMusik' | 'sport' | 'vkDeutsch' | 'vkMathe' | 'profil' | 'zusatz'

export interface Subject {
  id: string
  name: string
  short: string
  group: Group
  field: Field | null
  /** Weekly hours at the basic level; the Leistungsfach adds two. */
  hours: number
  canBeLeistungsfach: boolean
  /** Exam forms when the subject is not the Leistungsfach. Deutsch and Mathematik allow both. */
  examForms: ExamForm[]
}

const both: ExamForm[] = ['written', 'oral']
const oral: ExamForm[] = ['oral']
const s = (
  id: string, name: string, short: string, group: Group, field: Field | null,
  hours: number, canBeLeistungsfach: boolean, examForms: ExamForm[],
): Subject => ({ id, name, short, group, field, hours, canBeLeistungsfach, examForms })

export const SUBJECTS: Subject[] = [
  s('deutsch', 'Deutsch', 'D', 'deutsch', 'SLK', 4, false, both),
  s('mathematik', 'Mathematik', 'M', 'mathe', 'MINT', 4, false, both),
  ...([
    ['englisch', 'Englisch', 'E'], ['franzoesisch', 'Französisch', 'F'], ['latein', 'Latein', 'L'],
    ['griechisch', 'Griechisch', 'Gr'], ['italienisch', 'Italienisch', 'It'], ['russisch', 'Russisch', 'Ru'],
    ['spanisch', 'Spanisch', 'Sp'], ['chinesisch', 'Chinesisch', 'Chi'],
  ] as const).map(([id, name, short]) => s(id, name, short, 'fs', 'SLK', 3, true, both)),
  ...([
    ['franzoesisch-sb', 'Französisch', 'F'], ['italienisch-sb', 'Italienisch', 'It'], ['russisch-sb', 'Russisch', 'Ru'],
    ['spanisch-sb', 'Spanisch', 'Sp'], ['chinesisch-sb', 'Chinesisch', 'Chi'], ['polnisch-sb', 'Polnisch', 'Po'],
    ['tschechisch-sb', 'Tschechisch', 'Ts'], ['tuerkisch-sb', 'Türkisch', 'Tü'],
  ] as const).map(([id, name, short]) => s(id, `${name} (spät beginnend)`, short, 'fsSpaet', 'SLK', 3, false, oral)),
  s('biologie', 'Biologie', 'B', 'nw', 'MINT', 3, true, both),
  s('chemie', 'Chemie', 'C', 'nw', 'MINT', 3, true, both),
  s('physik', 'Physik', 'Ph', 'nw', 'MINT', 3, true, both),
  s('physik-bio', 'Physik (Biophysik)', 'Ph', 'nw', 'MINT', 3, false, oral),
  s('physik-astro', 'Physik (Astrophysik)', 'Ph', 'nw', 'MINT', 3, false, both),
  s('informatik', 'Informatik', 'Inf', 'inf', 'MINT', 3, true, both),
  s('informatik-sb', 'Informatik (spät beginnend)', 'Inf', 'infSpaet', 'MINT', 3, false, oral),
  s('geschichte', 'Geschichte', 'G', 'geschichte', 'GPR', 2, true, both),
  s('pug', 'Politik und Gesellschaft', 'PuG', 'pug', 'GPR', 2, true, both),
  s('geographie', 'Geographie', 'Geo', 'geoWr', 'GPR', 2, true, both),
  s('geographie-geologie', 'Geographie (Geologie)', 'Geo', 'geoWr', 'GPR', 2, false, oral),
  s('wr', 'Wirtschaft und Recht', 'WR', 'geoWr', 'GPR', 2, true, both),
  s('religion-ev', 'Evangelische Religionslehre', 'Ev', 'religion', 'GPR', 2, true, both),
  s('religion-kath', 'Katholische Religionslehre', 'K', 'religion', 'GPR', 2, true, both),
  s('religion-andere', 'Religionslehre (andere)', 'Rel', 'religion', 'GPR', 2, true, both),
  s('ethik', 'Ethik', 'Eth', 'religion', 'GPR', 2, true, both),
  s('kunst', 'Kunst', 'Ku', 'kunstMusik', 'SLK', 2, true, oral),
  s('musik', 'Musik', 'Mu', 'kunstMusik', 'SLK', 2, true, oral),
  s('sport', 'Sport', 'Spo', 'sport', null, 2, true, []),
  s('vk-deutsch', 'Vertiefungskurs Deutsch', 'VkD', 'vkDeutsch', 'SLK', 2, false, []),
  s('vk-mathematik', 'Vertiefungskurs Mathematik', 'VkM', 'vkMathe', 'MINT', 2, false, []),
  s('winf', 'Wirtschaftsinformatik', 'WInf', 'profil', 'GPR', 2, false, oral),
  s('sozarb', 'Sozialwissenschaftliche Arbeitsfelder', 'SwA', 'profil', 'GPR', 2, false, oral),
  ...([
    ['vokalensemble', 'Vokalensemble', 'SLK'], ['instrumentalensemble', 'Instrumentalensemble', 'SLK'],
    ['theater', 'Theater und Film', 'SLK'], ['tanz', 'Tanz- und Bewegungskünstetheater', 'SLK'],
    ['konversation', 'Fremdsprachige Konversation', 'SLK'], ['wirtschaftsenglisch', 'Wirtschaftsenglisch', 'SLK'],
    ['rhetorik', 'Rhetorik', 'SLK'], ['literatur', 'Literatur', 'SLK'], ['fotografie', 'Fotografie', 'SLK'],
    ['psychologie', 'Psychologie', 'GPR'], ['geologie', 'Geologie', 'GPR'], ['archaeologie', 'Archäologie', 'GPR'],
    ['sport-gesellschaft', 'Sport und Gesellschaft', 'GPR'], ['philosophie', 'Philosophie', 'GPR'],
    ['paedagogik', 'Pädagogik', 'GPR'], ['bc-praktikum', 'Biologisch-chemisches Praktikum', 'MINT'],
    ['informationstechnologie', 'Informationstechnologie', 'MINT'], ['zusatz-andere', 'Anderes Zusatzfach', 'SLK'],
  ] as const).map(([id, name, field]) => s(id, name, name.slice(0, 3), 'zusatz', field, 2, false, [])),
  s('astrophysik', 'Astrophysik (Zusatzfach)', 'Ast', 'zusatz', 'MINT', 3, false, []),
  s('biophysik', 'Biophysik (Zusatzfach)', 'Bph', 'zusatz', 'MINT', 3, false, []),
]

const byId = new Map(SUBJECTS.map((x) => [x.id, x]))
export const subject = (id: string): Subject => {
  const found = byId.get(id)
  if (!found) throw new Error(`Unbekanntes Fach: ${id}`)
  return found
}
export const isLanguage = (id: string) => ['fs', 'fsSpaet'].includes(subject(id).group)
export const isScience = (id: string) => subject(id).group === 'nw'
/** Deutsch, Mathematik and the Leistungsfach are taught at eA level. */
export const isAdvanced = (id: string, leistungsfach: string) =>
  id === 'deutsch' || id === 'mathematik' || id === leistungsfach
