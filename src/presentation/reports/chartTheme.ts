/** O canvas não entende var(): lê os tokens do CSS na hora de desenhar. */
export const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

export const chartFont = () => ({ family: token('--font-mono'), size: 11 })
