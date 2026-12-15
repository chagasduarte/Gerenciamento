import './components.css'
import { iconUri } from './ionIcons'

const PREFIX = 'data:image/svg+xml;utf8,'

/** Ícone do Ionicons que herda a cor do texto (como o <ion-icon> do app original). */
export function IonIcon({ name, className = '', style }: { name?: string | null; className?: string; style?: React.CSSProperties }) {
  const raw = iconUri(name)
  // O <ion-icon> aplica estas regras ao SVG; como máscara elas não existem, então vão embutidas no próprio SVG.
  const svg = (raw.startsWith(PREFIX) ? raw.slice(PREFIX.length) : raw).replace(
    /^(<svg[^>]*>)/,
    `$1<style>.ionicon{fill:#000;stroke:#000}.ionicon-fill-none{fill:none}.ionicon-stroke-width{stroke-width:32px}</style>`,
  )
  const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
  return (
    <span
      aria-hidden="true"
      className={`ion-icon ${className}`}
      style={{ WebkitMaskImage: url, maskImage: url, ...style }}
    />
  )
}
