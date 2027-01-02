import { Agentation } from 'agentation'

/** Development only: click an element, write a note, and the coding agent can read it. Port 4747 belongs to Tutor Dashboard. */
export default function Toolbar() {
  return <Agentation endpoint="http://localhost:4748" appName="Abi-Planer Plus" />
}
