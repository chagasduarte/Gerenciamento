import { IonIcon } from '../components/IonIcon'
import { PICKABLE_ICONS } from '../components/ionIcons'

interface Props {
  labelId: string
  value: string
  color: string
  onChange(icon: string): void
}

export function IconPicker({ labelId, value, color, onChange }: Props) {
  return (
    <div className="icon-grid" role="listbox" aria-labelledby={labelId}>
      {PICKABLE_ICONS.map((icon) => (
        <button
          key={icon}
          type="button"
          role="option"
          aria-selected={value === icon}
          aria-label={icon}
          className={`icon-option${value === icon ? ' icon-option--selected' : ''}`}
          style={{ '--selected-color': color } as React.CSSProperties}
          onClick={() => onChange(icon)}
        >
          <IonIcon name={icon} />
        </button>
      ))}
    </div>
  )
}
