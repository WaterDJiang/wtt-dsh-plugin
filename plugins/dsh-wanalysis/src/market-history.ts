import {marketSnapshotId, parseMarketSnapshotV1, type MarketField, type MarketBar} from './contracts';

async function request(url: URL, signal?: AbortSignal) {
  const timeout = AbortSignal.timeout(15000);
  const res = await fetch(url, {redirect:'error',signal:signal ? AbortSignal.any([signal,timeout]) : timeout});
  if (!res.ok) throw Object.assign(Error('历史数据源 HTTP '+res.status),{status:res.status});
  return res;
}

async function json(url:URL,signal?:AbortSignal){
  return (await request(url,signal)).json();
}

export async function stockDirectory(signal?: AbortSignal) {
  const raw = await json(new URL('https://www.cninfo.com.cn/new/data/szse_stock.json'), signal);
  if (!Array.isArray(raw.stockList)) throw Error('未取得全市场证券目录');
  const stocks = new Map<string,string>();
  for (const row of raw.stockList) {
    if (row.category !== 'A股' || !/^\d{6}$/.test(row.code) || !row.zwjc) continue;
    const market = /^6/.test(row.code) ? 'sh' : /^[03]/.test(row.code) ? 'sz' : /^[489]/.test(row.code) ? 'bj' : '';
    if (market) stocks.set(market+row.code, row.zwjc);
  }
  if (!stocks.size) throw Error('全市场证券目录为空');
  return [...stocks].map(([symbol,name])=>({symbol,name}));
}

const fields: MarketField[] = ['open','high','low','close','volume','amount','turnoverRate'];
const numeric = (value: unknown) => value === '' || value == null || !Number.isFinite(Number(value)) ? null : Number(value);

type Prior = ReturnType<typeof parseMarketSnapshotV1> | undefined;

function finishHistory(symbol:string,adjust:string,name:string,bars:MarketBar[],prior:Prior){
  const old=new Map(prior?.bars.map(b=>[b.date,b]));
  if(bars.some(b=>[b.open,b.high,b.low,b.close].some(x=>x===null)))throw Error('历史日线价格不完整');
  if(prior && prior.asOf>bars.at(-1)!.date)throw Error('历史源落后于本机行情');
  if(prior && bars.length<2000 && prior.bars[0]!.date<bars[0]!.date){
    const overlap=bars.filter(b=>old.has(b.date));
    if(!overlap.length || overlap.some(b=>Math.abs(b.close!-old.get(b.date)!.close!)>(symbol.startsWith('hk')?0.0005:0.011)))throw Error('复权基准无法衔接，已保留原归档');
    bars=[...prior.bars.filter(b=>b.date<bars[0]!.date),...bars].slice(-2000);
  }
  const data={schemaVersion:1,dataSemanticVersion:'market-bars-v1',adjust,period:'daily',basePeriod:'daily',fields,symbol,market:symbol.slice(0,2),code:symbol.slice(2),name,asOf:bars.at(-1)!.date,fetchedAt:new Date().toISOString(),bars,quality:{status:'valid',missingFields:fields.filter(f=>bars.some(b=>b[f]===null))}} as const;
  return parseMarketSnapshotV1({...data,snapshotId:marketSnapshotId(data)});
}

// Tencent search identifies ordinary shares. The quote supplies the actual trading currency.
export async function hkStocks(query:string,signal?:AbortSignal){
  const terms=query.trim().toLowerCase().split(/\s+/);
  const key=terms[0].replace(/^hk(?=\d)/,'');
  if(key.length<2)return [];
  const url=new URL('https://smartbox.gtimg.cn/s3/');
  url.search=new URLSearchParams({v:'2',t:'all',q:key}).toString();
  const body=await (await request(url,signal)).text();
  const value=/^\s*v_hint="([^"]*)";?\s*$/.exec(body);
  if(!value)throw Error('港股证券目录格式无效');
  return value[1].split('^').flatMap(row=>{
    const [market,code,escaped,,type]=row.split('~');
    if(market!=='hk' || type!=='GP' || !/^0\d{4}$/.test(code) || !escaped)return [];
    const symbol='hk'+code;
    const name=escaped.replace(/\\u([\da-f]{4})/gi,(_,n)=>String.fromCharCode(parseInt(n,16)));
    return terms.slice(1).every(term=>(symbol+' '+name).includes(term)) ? [{market,code,symbol,name}] : [];
  });
}

async function checkHkStock(symbol:string,signal?:AbortSignal){
  const [stocks,response]=await Promise.all([
    hkStocks(symbol,signal),
    request(new URL('https://qt.gtimg.cn/q=r_'+symbol),signal),
  ]);
  const quote=new TextDecoder('gb18030').decode(await response.arrayBuffer()).split('~');
  if(!stocks.some(stock=>stock.symbol===symbol) || quote[2]!==symbol.slice(2) || quote[75]!=='HKD')
    throw Error('未能确认该证券为港元普通股');
}

class HistorySourceUnavailable extends Error {}

async function eastmoneyWindow(symbol:string,prior:Prior,signal?:AbortSignal){
  const hk=symbol.startsWith('hk');
  const market=hk?116:symbol.startsWith('sh')?1:0;
  const code=symbol.slice(2);
  const url=new URL('/api/qt/stock/kline/get',hk?'https://33.push2his.eastmoney.com':'https://push2his.eastmoney.com');
  url.search=new URLSearchParams({secid:market+'.'+code,klt:'101',fqt:'1',end:new Date(Date.now()+8*3600000).toISOString().slice(0,10).replaceAll('-',''),lmt:hk || (prior?.bars.length??0)>640?'2000':'640',
    fields1:'f1,f2,f3,f4,f5,f6',fields2:'f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61'}).toString();
  const {data}=await json(url,signal).catch(error=>{
    if(hk && !signal?.aborted && (!error.status || error.status>=500))
      throw new HistorySourceUnavailable(error.message);
    throw error;
  });
  if(data?.code!==code || data.market!==market || !data.name || !Array.isArray(data.klines) || !data.klines.length)
    throw Error('备用历史源未返回该证券');
  const old=new Map(prior?.bars.map(b=>[b.date,b]));
  const bars=data.klines.map((line:string)=>{
    const [date,open,close,high,low,volume,amount,,,,turnoverRate]=line.split(',');
    return {date,open:numeric(open),high:numeric(high),low:numeric(low),close:numeric(close),
      volume:numeric(volume),amount:numeric(amount)??(hk?null:old.get(date)?.amount??null),
      turnoverRate:numeric(turnoverRate)??(hk?null:old.get(date)?.turnoverRate??null)};
  });
  if(hk && bars.some(b=>b.date.replaceAll('-','')>url.searchParams.get('end')! || b.low===null || b.low<=0))
    throw Error('港股历史日期或复权价格无效，已保留原归档');
  return finishHistory(symbol,'qfq',data.name,bars,prior);
}

async function tencentHkWindow(symbol:string,prior:Prior,signal?:AbortSignal){
  const url=new URL('https://web.ifzq.gtimg.cn/appstock/app/hkfqkline/get');
  const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
  let end=today, name='';
  let bars:MarketBar[]=[];
  while(bars.length<2000){
    // An explicit end date omits the in-progress session on the newest page.
    url.searchParams.set('param',[symbol,'day','',bars.length ? end : '','640','qfq'].join(','));
    const stock=(await json(url,signal)).data?.[symbol];
    const quote=stock?.qt?.[symbol], rows=stock?.qfqday;
    if(quote?.[2]!==symbol.slice(2) || quote[75]!=='HKD' || !quote[1] || !Array.isArray(rows) || !rows.length || rows.length>640)
      throw Error('腾讯未返回该港股的港元前复权日线');
    name=quote[1];
    const page:MarketBar[]=rows.map(([date,open,close,high,low,volume])=>({
      date,open:numeric(open),high:numeric(high),low:numeric(low),close:numeric(close),volume:numeric(volume),
      amount:null,turnoverRate:null,
    }));
    if(page.some((b,i)=>!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || b.date>end || (i>0 && b.date<=page[i-1].date) || b.low===null || b.low<=0))
      throw Error('腾讯港股历史日期或复权价格无效');
    if(bars.length){
      const overlap=page.pop()!;
      if(overlap.date!==end || overlap.close!==bars[0].close)throw Error('港股分页复权基准不一致');
    }
    bars=page.concat(bars);
    if(rows.length<640)break;
    end=bars[0].date;
  }
  const previous=new Map(prior?.bars.map(b=>[b.date,b]));
  for(const bar of bars){
    const old=previous.get(bar.date);
    if(old && old.volume===bar.volume && old.close===bar.close){
      bar.amount=old.amount;bar.turnoverRate=old.turnoverRate;
    }
  }
  return finishHistory(symbol,'qfq',name,bars.slice(-2000),prior);
}

async function tencentWindow(symbol:string, adjust:string, prior:ReturnType<typeof parseMarketSnapshotV1>|undefined, signal?:AbortSignal) {
  async function history(endpoint:string){
    const url=new URL('https://web.ifzq.gtimg.cn/appstock/app/'+endpoint+'/get');
    url.searchParams.set('param',[symbol,'day','','','640',adjust].join(','));
    const stock=(await json(url,signal)).data?.[symbol];
    const quote=stock?.qt?.[symbol],rows=stock?.[adjust+'day'];
    if(!Array.isArray(rows)||!rows.length||quote?.[2]!==symbol.slice(2))throw Error('历史源未返回该股票日线');
    return {quote,rows};
  }
  const {quote,rows}=await history('newfqkline').catch(error=>{
    if(signal?.aborted||error.status===429)throw error;
    return history('fqkline');
  });
  const aux = new URL('https://q.stock.sohu.com/hisHq');
  aux.search = new URLSearchParams({code:'cn_'+symbol.slice(2),start:String(rows[0][0]).replaceAll('-',''),end:String(rows.at(-1)[0]).replaceAll('-',''),stat:'0',order:'A',period:'d',rt:'json'}).toString();
  const supplemental = await json(aux,signal).catch(error=>{
    if(signal?.aborted || error.status===429)throw error;
    return [];
  });
  const byDate = new Map<string,unknown[]>();
  if (supplemental[0]?.code==='cn_'+symbol.slice(2)) for(const row of supplemental[0].hq??[]) byDate.set(row[0],row);
  const old = new Map(prior?.bars.map(b=>[b.date,b]));
  const bars:MarketBar[] = rows.map((row:unknown[])=>{
    const [date,open,close,high,low,volume]=row;
    const lots=numeric(volume), previous=old.get(String(date)), extra=byDate.get(String(date));
    const amount=numeric(extra?.[8]),turnover=numeric(String(extra?.[9]??'').replace('%',''));
    return {date:String(date),open:numeric(open),high:numeric(high),low:numeric(low),close:numeric(close),volume:lots,amount:amount===null?previous?.amount??null:amount*10000,turnoverRate:turnover??previous?.turnoverRate??null};
  });
  return finishHistory(symbol,adjust,quote[1],bars,prior);
}

export async function historicalWindow(symbol:string,adjust:string,prior:Prior,signal?:AbortSignal){
  if(symbol.startsWith('hk')){
    if(adjust!=='qfq' || !/^hk0\d{4}$/.test(symbol))throw Error('仅支持港元普通股前复权日线');
    await checkHkStock(symbol,signal);
    try {return await eastmoneyWindow(symbol,prior,signal)}
    catch(primary){
      if(!(primary instanceof HistorySourceUnavailable) || signal?.aborted)throw primary;
      try{return await tencentHkWindow(symbol,prior,signal)}
      catch(backup){
        if(signal?.aborted || backup.status===429)throw backup;
        throw Error('东方财富：'+primary.message+'；腾讯港股日线：'+backup.message);
      }
    }
  }
  let errorMessage='';
  if(adjust==='qfq' && /^(sz|sh)/.test(symbol)){
    try {return await eastmoneyWindow(symbol,prior,signal)}
    catch(error){if(signal?.aborted || error.status===429)throw error;errorMessage=error.message}
  }
  try {return await tencentWindow(symbol,adjust,prior,signal)}
  catch(error){
    if(!errorMessage || signal?.aborted || error.status===429)throw error;
    throw Error('东方财富：'+errorMessage+'；腾讯历史：'+error.message);
  }
}
