const dollars = new Intl.NumberFormat('en-US')

export const formatDollars = (value: number) => `$${dollars.format(value)}`

export const formatMoney = (value: number) => `${formatDollars(value)} USD`
