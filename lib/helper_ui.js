export const currenciesDisplayItems = (items) => (
  items.map(item => ({
    value: item.name,
    name: `${item.displayName} — ${item.description}`,
  }))
);

export const currenciesDisplayItemsMini = (items) => (
  items.map(item => ({
    value: item.name,
    name: `${item.displayName}`,
  }))
);