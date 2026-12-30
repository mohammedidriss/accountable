/** '1 deal', '3 deals', '0 deals'. */
export function count(number: number, one: string, many = `${one}s`) {
  return `${number} ${number === 1 ? one : many}`
}
