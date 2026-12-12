// Central Currency Configuration and Formatter
export const DEFAULT_CURRENCY = "Tk";

export const getStoreCurrency = () => {
  return localStorage.getItem("store_currency") || DEFAULT_CURRENCY;
};

export const formatPrice = (amount, customCurrency) => {
  const currency = customCurrency || getStoreCurrency();
  if (amount === undefined || amount === null || isNaN(Number(amount))) {
    return `${currency} 0.00`;
  }
  return `${currency} ${Number(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default formatPrice;
