// Common benchmarks remain discoverable before a new archive has downloaded its directory.
const common = [
  ['sz000001','平安银行'], ['sh000001','上证指数','上证综指 上海综合指数'],
  ['sh000300','沪深300'], ['sh000016','上证50'], ['sh000905','中证500'],
  ['sz399001','深证成指'], ['sz399006','创业板指'],
  ['sh510300','沪深300ETF华泰柏瑞'], ['sz159915','创业板ETF易方达'], ['sh510050','上证50ETF华夏'],
  ['hkHSI','恒生指数','恒指'], ['hkHSCEI','国企指数','恒生中国企业指数'],
  ['hkHSTECH','恒生科技指数','恒科指'], ['hk02800','盈富基金','ETF'],
  ['hk02828','恒生中国企业','ETF'], ['hk03033','南方恒生科技','ETF'], ['hk03032','恒生科技ETF'],
];

export const isIndex = (symbol:string) => /^(?:sh000\d{3}|sz399\d{3}|hk[A-Z][A-Z0-9]{0,15})$/.test(symbol);
export const isMainlandFund = (symbol:string) => /^(?:sh5\d{5}|sz1[568]\d{4})$/.test(symbol);
const rawHkFunds = new Set(['hk02800','hk02828','hk03033','hk03032']);
export const defaultAdjustment = (symbol:string) => isIndex(symbol) || rawHkFunds.has(symbol) ? '' : 'qfq';
export const priceDecimals = (symbol:string) => isMainlandFund(symbol) || /^hk\d{5}$/.test(symbol) ? 3 : 2;
export function commonSecurities(query:string,hk:boolean) {
  const terms=query.toLowerCase().trim().split(/\s+/);
  if(!terms[0])return [];
  return common.filter(([symbol,name,aliases])=>symbol.startsWith('hk')===hk && terms.every(t=>(symbol+' '+name+' '+(aliases??'')).toLowerCase().includes(t)))
    .map(([symbol,name])=>({symbol,name,market:symbol.slice(0,2),code:symbol.slice(2)}));
}
