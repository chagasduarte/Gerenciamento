const cents = (n: number) => Math.round(n * 100)

/**
 * Indicador concluído: o realizado chegou exatamente ao previsto (ex.: 200 de 200).
 * Nesse caso o cartão mostra só o número grande, sem "de R$ 200" nem barra. Compara em centavos.
 */
export function isSettled(current: number, target: number): boolean {
  return cents(current) === cents(target)
}
